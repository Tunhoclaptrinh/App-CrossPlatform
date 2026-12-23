/* eslint-env node */
const { createHash, timingSafeEqual } = require('node:crypto');
const { readFileSync, writeFileSync, renameSync } = require('node:fs');
const QRCode = require('qrcode');
const { membership } = require('./membership.cjs');
const { serveDashboard } = require('./dashboard.cjs');

const digest = value => createHash('sha256').update(value).digest('hex');
const MAX_BYTES = 16 * 1024 * 1024;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function send(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function readJson(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
    throw new HttpError(415, 'Expected JSON');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > MAX_BYTES) {
      req.resume();
      throw new HttpError(413, 'Request too large');
    }
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw new HttpError(400, 'Invalid JSON object');
  }
}

function createGateway({ publicUrl, ownerToken, webhookUrl, webhookKey, label, statePath, sendCode }) {
  const origin = new URL(publicUrl);
  const upstream = new URL(webhookUrl);
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.search || origin.hash ||
      !/^(?:\/[\w-]+)*\/?$/.test(origin.pathname) ||
      upstream.protocol !== 'https:' || upstream.username || upstream.password || upstream.hash ||
      typeof ownerToken !== 'string' || !/^[\x21-\x7e]{32,}$/.test(ownerToken)) {
    throw new Error('Configure HTTPS URLs and an owner token with at least 32 printable characters');
  }
  const prefix = origin.pathname.replace(/\/$/, '');
  const base = origin.origin + prefix;
  const ownerHash = Buffer.from(digest(ownerToken), 'hex');
  let state;
  try {
    state = JSON.parse(readFileSync(statePath, 'utf8'));
    if (!Array.isArray(state.devices) || !Array.isArray(state.invites)) throw new Error('Invalid device registry');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    state = { devices: [], invites: [] };
  }

  function save(next) {
    const temporary = statePath + '.tmp';
    writeFileSync(temporary, JSON.stringify(next), { mode: 0o600, flush: true });
    renameSync(temporary, statePath);
    state = next;
  }

  // Discard legacy deny entries after clearing any credentials they invalidated.
  if ('blocked' in state) {
    const { blocked: legacyBlocked, ...registry } = state;
    const removedEmails = new Set(legacyBlocked);
    save({
      ...registry,
      devices: registry.devices.filter(row => !removedEmails.has(row.email)),
      invites: registry.invites.filter(row => !removedEmails.has(row.email)),
    });
  }

  const members = membership({ getState: () => state, save, ownerToken, sendCode,
    fail: (status, message) => { throw new HttpError(status, message); } });

  function owner(req) {
    const bearer = /^Bearer (.+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!bearer || !timingSafeEqual(Buffer.from(digest(bearer), 'hex'), ownerHash)) {
      throw new HttpError(403, 'Owner access required');
    }
  }

  function device(req) {
    const id = req.headers['x-evesense-device-id'];
    const token = req.headers['x-evesense-token'];
    const record = state.devices.find(row => row.deviceId === id);
    if (!record || record.status !== 'approved' || !record.email ||
        record.revokedAt || !record.tokenHash || typeof token !== 'string' ||
        !timingSafeEqual(Buffer.from(digest(token), 'hex'), Buffer.from(record.tokenHash, 'hex'))) {
      throw new HttpError(401, 'Device authorization refused');
    }
    return record.deviceId;
  }

  return async (req, res) => {
    try {
      if (serveDashboard(req, res, prefix)) return;
      const route = req.method + ' ' + req.url.split('?')[0].replace(/\/$/, '');
      if (route === 'GET ' + prefix + '/health') return send(res, 200, { ok: true });
      if (route === 'GET ' + prefix + '/v1/admin/devices') {
        owner(req);
        const devices = state.devices
          .map(({ tokenHash: _tokenHash, proofHash: _proofHash, ...row }) => ({ ...row, status: row.status ?? 'legacy' }));
        return send(res, 200, { devices });
      }
      if (route === 'POST ' + prefix + '/v1/pair/invite') {
        owner(req);
        const { ttlSeconds = 900, email } = await readJson(req);
        if (!Number.isInteger(ttlSeconds) || ttlSeconds < 60 || ttlSeconds > 3600) {
          throw new HttpError(400, 'Invite expiry must be between 60 and 3600 seconds');
        }
        const { inviteCode, exp } = members.mint(email, ttlSeconds);
        const payload = {
          v: 1, provider: 'gateway', name: label, exp,
          invite_code: inviteCode, claim_url: base + '/v1/pair/claim', approval: 'email',
          webhook_url: base + '/v1/tasks/dispatch',
        };
        const pairingUrl = 'evesense://pair?d=' + Buffer.from(JSON.stringify(payload)).toString('base64url');
        const qrDataUrl = await QRCode.toDataURL(pairingUrl, {
          errorCorrectionLevel: 'M', margin: 4, scale: 6,
        }).catch(() => undefined);
        return send(res, 201, { inviteCode, pairingUrl, qrDataUrl, expiresAt: new Date(exp * 1000).toISOString() });
      }
      if (route === 'POST ' + prefix + '/v1/pair/claim') {
        const body = await readJson(req);
        if (body.action === 'sendCode') return send(res, 200, await members.send(body));
        if (body.action === 'verify') return send(res, 200, members.verify(body));
        if (body.action === 'status') return send(res, 200, members.status(body));
        throw new HttpError(400, 'approvalRequired');
      }
      if (route === 'POST ' + prefix + '/v1/admin/devices/decision') {
        owner(req);
        return send(res, 200, members.decide(await readJson(req)));
      }
      if (route === 'POST ' + prefix + '/v1/admin/members/remove-devices') {
        owner(req);
        return send(res, 200, members.removeDevices(await readJson(req)));
      }
      if (route === 'POST ' + prefix + '/v1/admin/members/block') {
        owner(req);
        const body = await readJson(req);
        if (typeof body.block !== 'boolean') throw new HttpError(400, 'invalidMember');
        // Older builds use this endpoint for expulsion and re-invitation.
        if (body.block) members.removeDevices(body);
        return send(res, 200, { blocked: false });
      }
      if (route === 'POST ' + prefix + '/v1/admin/devices/revoke') {
        owner(req);
        const { deviceId } = await readJson(req);
        const record = state.devices.find(row => row.deviceId === deviceId);
        if (!record) throw new HttpError(404, 'Device not found');
        if (!record.revokedAt) {
          const revokedAt = new Date().toISOString();
          save({ ...state, devices: state.devices.map(row => row === record ? { ...row, revokedAt } : row) });
        }
        return send(res, 200, { deviceId, revoked: true });
      }
      if (route === 'POST ' + prefix + '/v1/tasks/dispatch') {
        device(req);
        const payload = await readJson(req);
        // Authorization may have changed while a request body was being uploaded.
        const id = device(req);
        if (payload.event === 'evesense.ping' && payload.event_type === 'ping') return send(res, 200, { ok: true });
        if (payload.protocol === 'evesense-aead-v1' || req.headers['x-evesense-encrypted']) {
          throw new HttpError(400, 'This Gateway uses HTTPS JSON pairing');
        }
        const headers = { 'Content-Type': 'application/json', 'x-evesense-device-id': id };
        if (webhookKey) headers['x-make-apikey'] = webhookKey;
        const eventId = req.headers['x-evesense-event-id'];
        if (typeof eventId === 'string') headers['x-evesense-event-id'] = eventId;
        try {
          const response = await fetch(upstream, {
            method: 'POST', headers, body: JSON.stringify({
              ...payload, context: { ...payload.context, deviceId: id },
            }),
            redirect: 'error', signal: AbortSignal.timeout(8000),
          });
          if (!response.ok) {
            await response.body?.cancel();
            return send(res, 502, { success: false, upstreamStatus: response.status });
          }
          const text = await response.text();
          if (text.includes(upstream.href) || text.includes(encodeURIComponent(upstream.href)) ||
              (webhookKey && text.includes(webhookKey))) {
            return send(res, 200, { success: true, eventId: payload.eventId });
          }
          try {
            return send(res, 200, JSON.parse(text));
          } catch {
            return send(res, 200, { success: true, eventId: payload.eventId });
          }
        } catch {
          return send(res, 502, { success: false, message: 'Webhook delivery failed' });
        }
      }
      return send(res, 404, { message: 'Route not found' });
    } catch (error) {
      return send(res, error.status ?? 500, { message: error.status ? error.message : 'Gateway error' });
    }
  };
}

module.exports = { createGateway };
