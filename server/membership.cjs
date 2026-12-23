/* eslint-env node */
const { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } = require('node:crypto');
const { MailDeliveryError } = require('./resend.cjs');

const hash = value => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const validToken = value => typeof value === 'string' && /^[\w-]{43}$/.test(value);
const normalizeEmail = value => typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  ? value.trim().toLowerCase() : '';
const RESUME_SECONDS = 7 * 24 * 60 * 60;

function membership({ getState, save, ownerToken, sendCode, fail }) {
  const now = () => Math.floor(Date.now() / 1000);

  function inviteFor(code) {
    const invite = validToken(code) && getState().invites.find(item => item.codeHash === hash(code) && item.email);
    const request = invite && getState().devices.find(row => row.deviceId === invite.deviceId);
    if (!invite || (request ? invite.exp + RESUME_SECONDS : invite.exp) <= now()) {
      fail(410, 'inviteExpired');
    }
    if (request?.revokedAt) fail(403, 'membershipBlocked');
    if (request?.status === 'denied') fail(403, 'membershipDenied');
    return { invite, request };
  }

  function updateInvite(invite, next, devices = getState().devices) {
    save({ ...getState(), devices, invites: getState().invites.map(item => item === invite ? next : item) });
  }

  const codeHash = (invite, code) => createHmac('sha256', ownerToken).update(invite.codeHash + ':' + code).digest('hex');

  return {
    mint(emailValue, ttl) {
      const email = normalizeEmail(emailValue);
      if (!email) fail(400, 'emailRequired');
      if (!sendCode) fail(503, 'emailUnavailable');
      const state = getState();
      const invites = state.invites.filter(item => item.exp + (item.deviceId ? RESUME_SECONDS : 0) > now());
      if (invites.filter(item => !item.deviceId).length >= 100) fail(429, 'inviteLimit');
      const inviteCode = token();
      const exp = now() + ttl;
      save({ ...state, invites: [...invites, { codeHash: hash(inviteCode), email, exp }] });
      return { inviteCode, exp };
    },

    async send(body) {
      const { invite } = inviteFor(body.inviteCode);
      if (!sendCode) fail(503, 'emailUnavailable');
      const recent = getState().invites.filter(item => item.email === invite.email && item.sentAt > now() - 60);
      if (recent.length) fail(429, 'codeCooldown');
      if ((invite.sends || 0) >= 12) fail(429, 'codeLimit');
      const code = String(randomInt(100_000_000)).padStart(8, '0');
      const challenge = { ...invite, otpHash: codeHash(invite, code), codeExp: now() + 600, sentAt: now(),
        attempts: 0, sends: (invite.sends || 0) + 1 };
      updateInvite(invite, challenge);
      try {
        await sendCode(invite.email, code);
      } catch (error) {
        if (error instanceof MailDeliveryError && error.code !== 'emailUnavailable') {
          fail(422, error.code);
        }
        fail(502, 'emailUnavailable');
      }
      return { status: 'codeSent' };
    },

    verify(body) {
      const { invite, request } = inviteFor(body.inviteCode);
      if (!invite.otpHash || invite.codeExp <= now() || invite.attempts >= 5) fail(400, 'codeExpired');
      if (typeof body.code !== 'string' || !/^\d{8}$/.test(body.code) ||
          !timingSafeEqual(Buffer.from(invite.otpHash, 'hex'), Buffer.from(codeHash(invite, body.code), 'hex'))) {
        updateInvite(invite, { ...invite, attempts: invite.attempts + 1 });
        fail(400, 'codeIncorrect');
      }
      const requestToken = token();
      // eslint-disable-next-line no-control-regex
      const name = typeof body.deviceName === 'string' && body.deviceName.replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, 64);
      const deviceId = request?.deviceId || randomUUID();
      const deviceKind = ['phone', 'tablet', 'computer'].includes(body.deviceKind) ? body.deviceKind : undefined;
      const record = { ...request, deviceId, deviceName: request?.deviceName || name || 'EveSense Mobile',
        deviceKind: request?.deviceKind ?? deviceKind,
        email: invite.email, status: request?.status || 'pending',
        requestedAt: request?.requestedAt || new Date().toISOString(), proofHash: hash(requestToken) };
      const devices = getState().devices.filter(row => row.deviceId !== deviceId);
      updateInvite(invite, { ...invite, deviceId, otpHash: undefined }, [...devices, record]);
      return { deviceId, requestToken, status: record.status };
    },

    status(body) {
      const record = getState().devices.find(row => row.deviceId === body.deviceId);
      if (!record || !validToken(body.requestToken) || record.proofHash !== hash(body.requestToken)) fail(401, 'requestInvalid');
      if (record.revokedAt) fail(403, 'membershipBlocked');
      if (record.status !== 'approved') return { status: record.status };
      if (record.tokenHash !== record.proofHash) {
        const state = getState();
        save({ ...state, devices: state.devices.map(row => row === record ? { ...row, tokenHash: row.proofHash } : row) });
      }
      return { status: 'approved', deviceId: record.deviceId, deviceToken: body.requestToken };
    },

    decide({ deviceId, action }) {
      const state = getState();
      const record = state.devices.find(row => row.deviceId === deviceId);
      if (!record) fail(404, 'deviceNotFound');
      if (!['approve', 'deny'].includes(action)) fail(400, 'invalidDecision');
      const status = action === 'approve' ? 'approved' : 'denied';
      if (record.status === status && !record.revokedAt) return { status };
      if (record.status !== 'pending' || record.revokedAt) fail(409, 'requestClosed');
      const pairedAt = status === 'approved' ? new Date().toISOString() : undefined;
      save({ ...state, devices: state.devices.map(row => row === record ? { ...row, status, pairedAt } : row) });
      return { status };
    },

    removeDevices({ email: value }) {
      const email = normalizeEmail(value);
      if (!email) fail(400, 'invalidMember');
      const state = getState();
      const removed = new Set(state.devices.filter(row => row.email === email).map(row => row.deviceId));
      if (removed.size) {
        save({ ...state,
          devices: state.devices.filter(row => !removed.has(row.deviceId)),
          invites: state.invites.filter(item => !removed.has(item.deviceId)),
        });
      }
      return { removed: removed.size };
    },
  };
}

module.exports = { membership };
