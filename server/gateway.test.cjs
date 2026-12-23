/* eslint-env node */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, readFile, writeFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { PNG } = require('pngjs');
const decodeQr = require('jsqr');
const { createGateway } = require('./gateway.cjs');
const { sendResendCode } = require('./resend.cjs');

test('Resend test-sender refusal becomes a Gateway validation response without exposing the recipient', async t => {
  const email = 'other@example.test';
  const dir = await mkdtemp(join(tmpdir(), 'evesense-email-error-'));
  const realFetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    name: 'validation_error',
    message: 'You can only send testing emails to your own email address (' + email + ').',
  }, { status: 403 }));
  const ownerToken = 'o'.repeat(43);
  const server = createServer(createGateway({
    publicUrl: 'https://gateway.example.test', ownerToken, webhookUrl: 'https://hooks.example.test/path',
    statePath: join(dir, 'devices.json'),
    sendCode: (to, code) => sendResendCode({ key: 'test', from: 'onboarding@resend.dev', email: to, code }),
  })).listen(0, '127.0.0.1');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  });
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (path, data) => realFetch(base + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ownerToken },
    body: JSON.stringify(data),
  });
  const { inviteCode } = await (await post('/v1/pair/invite', { email })).json();
  const result = await post('/v1/pair/claim', { inviteCode, action: 'sendCode' });
  assert.equal(result.status, 422);
  assert.deepEqual(await result.json(), { message: 'testSenderRestricted' });
});

test('expulsion removes a member’s devices and allows rejoining through a fresh approval', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'evesense-gateway-'));
  const servers = [];
  t.after(async () => {
    for (const server of servers) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
    await rm(dir, { recursive: true, force: true });
  });
  const owner = 'a'.repeat(43);
  const codes = new Map();
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const options = {
    publicUrl: 'https://office.example/team', ownerToken: owner, label: 'Office',
    webhookUrl: 'https://hooks.example/secret', webhookKey: 'upstream-only',
    statePath: join(dir, 'devices.json'),
    sendCode: async (email, code) => { codes.set(email, code); },
  };
  const clientFetch = globalThis.fetch;
  const forwarded = [];
  t.mock.method(globalThis, 'fetch', async (url, outbound) => {
    assert.equal(url.href, options.webhookUrl);
    forwarded.push(outbound);
    const { eventId } = JSON.parse(outbound.body);
    return Response.json({ eventId, status: 'COMPLETED', ...(eventId === 'still-allowed' && { url: options.webhookUrl }) });
  });
  async function boot(config = options) {
    const server = createServer(createGateway(config)).listen(0, '127.0.0.1');
    servers.push(server);
    await once(server, 'listening');
    return (path, body, headers = {}) => clientFetch(
      'http://127.0.0.1:' + server.address().port + '/team/v1' + path,
      { method: body === undefined ? 'GET' : 'POST',
        body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...headers } },
    );
  }
  const call = await boot();
  const admin = { Authorization: 'Bearer ' + owner };
  const dashboardUrl = new URL('/team/dashboard', (await call('/admin/devices', undefined, admin)).url);
  const dashboard = await clientFetch(dashboardUrl);
  assert.equal(dashboard.status, 200);
  assert.match(dashboard.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  const page = await dashboard.text();
  assert.match(page, /Quản lý thiết bị/);
  assert.ok(!page.includes(owner) && !page.includes(options.webhookUrl));
  const script = await clientFetch(new URL('./dashboard.js', dashboardUrl));
  assert.equal(script.status, 200);
  assert.match(await script.text(), /location\.protocol !== 'https:'/);
  const aEmail = 'a@example.com';
  const bEmail = 'b@example.com';
  const claim = (body, client = call) => client('/pair/claim', { deviceName: 'Pixel 8 · Android 16', ...body });
  async function mint(email) {
    const result = await call('/pair/invite', { ttlSeconds: 900, email }, admin);
    assert.equal(result.status, 201);
    return result.json();
  }
  const invite = await mint(aEmail);
  const payload = JSON.parse(Buffer.from(invite.pairingUrl.split('d=')[1], 'base64url').toString());
  assert.equal(payload.claim_url, options.publicUrl + '/v1/pair/claim');
  assert.equal(payload.webhook_url, options.publicUrl + '/v1/tasks/dispatch');
  assert.equal(payload.approval, 'email');
  const png = PNG.sync.read(Buffer.from(invite.qrDataUrl.split(',')[1], 'base64'));
  const qr = decodeQr(new Uint8ClampedArray(png.data), png.width, png.height);
  assert.equal(qr?.data, invite.pairingUrl);
  assert.ok(!JSON.stringify(payload).includes(options.webhookUrl));
  assert.ok(!JSON.stringify(payload).includes(aEmail));
  assert.equal((await claim({ inviteCode: invite.inviteCode })).status, 400);
  async function request(inviteCode, email, client = call) {
    assert.equal((await claim({ action: 'sendCode', inviteCode, email: 'pretender@example.com' }, client)).status, 200);
    assert.ok(!codes.has('pretender@example.com'));
    assert.equal((await claim({ action: 'verify', inviteCode, code: 'wrong' }, client)).status, 400);
    const body = { action: 'verify', inviteCode, code: codes.get(email), deviceKind: 'phone' };
    const claims = await Promise.all([claim(body, client), claim(body, client)]);
    assert.deepEqual(claims.map(response => response.status).sort(), [200, 400]);
    return claims.find(response => response.ok).json();
  }
  async function approve(pending, client = call) {
    assert.equal((await claim({ ...pending, action: 'status' }, client).then(response => response.json())).status, 'pending');
    assert.equal((await client('/tasks/dispatch', {}, {
      'x-evesense-device-id': pending.deviceId, 'x-evesense-token': pending.requestToken,
    })).status, 401);
    assert.equal((await client('/admin/devices/decision', { deviceId: pending.deviceId, action: 'approve' }, admin)).status, 200);
    return claim({ ...pending, action: 'status' }, client).then(response => response.json());
  }
  const a = await approve(await request(invite.inviteCode, aEmail));
  const b = await approve(await request((await mint(bEmail)).inviteCode, bEmail));
  assert.notEqual(a.deviceId, b.deviceId);
  assert.notEqual(a.deviceToken, b.deviceToken);
  const auth = (phone, id = phone.deviceId) => ({
    'x-evesense-device-id': id, 'x-evesense-token': phone.deviceToken,
  });
  const member = { Authorization: 'Bearer ' + a.deviceToken };
  assert.equal((await call('/admin/devices', undefined, member)).status, 403);
  assert.equal((await call('/pair/invite', {}, member)).status, 403);
  assert.equal((await call('/admin/devices/revoke', { deviceId: b.deviceId }, member)).status, 403);
  assert.equal((await call('/admin/devices/decision', { deviceId: b.deviceId, action: 'approve' }, member)).status, 403);
  assert.equal((await call('/admin/members/remove-devices', { email: bEmail }, member)).status, 403);
  const otherOwner = 'b'.repeat(43);
  const other = await boot({ ...options, ownerToken: otherOwner, statePath: join(dir, 'other.json') });
  assert.equal((await other('/admin/devices', undefined, admin)).status, 403);
  assert.deepEqual((await (await other('/admin/devices', undefined, {
    Authorization: 'Bearer ' + otherOwner,
  })).json()).devices, []);
  assert.equal((await other('/tasks/dispatch', {}, auth(a))).status, 401);
  const list = await (await call('/admin/devices', undefined, admin)).json();
  assert.equal(list.devices.length, 2);
  assert.ok(list.devices.every(row => row.deviceName === 'Pixel 8 · Android 16' && !('tokenHash' in row) && !('proofHash' in row)));
  assert.ok(list.devices.every(row => row.deviceKind === 'phone'));
  assert.equal((await call('/tasks/dispatch', {}, auth(a, b.deviceId))).status, 401);
  const ping = { event: 'evesense.ping', event_type: 'ping' };
  assert.equal((await call('/tasks/dispatch', ping, auth(a))).status, 200);
  assert.equal(forwarded.length, 0);
  for (const phone of [a, b]) {
    assert.equal((await call('/tasks/dispatch', { eventId: phone.deviceId }, auth(phone))).status, 200);
  }
  assert.equal((await call('/admin/devices/revoke', { deviceId: a.deviceId }, admin)).status, 200);
  now += 61_000;
  const aSecond = await approve(await request((await mint(aEmail)).inviteCode, aEmail));
  now += 61_000;
  const waiting = await request((await mint(aEmail)).inviteCode, aEmail);
  const unused = await mint(aEmail);
  const expel = await call('/admin/members/remove-devices', { email: aEmail }, admin);
  assert.equal(expel.status, 200);
  assert.deepEqual(await expel.json(), { removed: 3 });
  assert.deepEqual(await (await call('/admin/members/remove-devices', { email: aEmail }, admin)).json(), { removed: 0 });
  const afterExpulsion = await (await call('/admin/devices', undefined, admin)).json();
  assert.deepEqual(afterExpulsion.devices.map(row => row.deviceId), [b.deviceId]);
  const registry = JSON.parse(await readFile(options.statePath, 'utf8'));
  assert.ok(registry.devices.every(row => row.email !== aEmail));
  assert.equal(registry.invites.filter(item => item.email === aEmail).length, 1);
  assert.ok(!('blocked' in registry));
  const restarted = await boot();
  assert.equal((await restarted('/tasks/dispatch', { eventId: 'blocked' }, auth(a))).status, 401);
  assert.equal((await restarted('/tasks/dispatch', ping, auth(a))).status, 401);
  assert.equal((await restarted('/tasks/dispatch', {}, auth(aSecond))).status, 401);
  assert.equal((await claim({ ...waiting, action: 'status' }, restarted)).status, 401);
  assert.equal((await claim({ action: 'sendCode', inviteCode: invite.inviteCode }, restarted)).status, 410);
  const allowed = await restarted('/tasks/dispatch', {
    eventId: 'still-allowed', context: { deviceId: a.deviceId },
  }, auth(b));
  assert.equal(allowed.status, 200);
  assert.ok(!(await allowed.text()).includes(options.webhookUrl));
  assert.equal(forwarded.length, 3);
  assert.deepEqual(forwarded.at(-1).headers, {
    'Content-Type': 'application/json', 'x-evesense-device-id': b.deviceId, 'x-make-apikey': 'upstream-only',
  });
  assert.equal(JSON.parse(forwarded.at(-1).body).context.deviceId, b.deviceId);
  now += 61_000;
  const freshInvite = await restarted('/pair/invite', { email: 'A@EXAMPLE.COM' }, admin);
  assert.equal(freshInvite.status, 201);
  const fresh = await approve(await request((await freshInvite.json()).inviteCode, aEmail, restarted), restarted);
  assert.notEqual(fresh.deviceId, aSecond.deviceId);
  assert.equal((await restarted('/tasks/dispatch', {}, auth(fresh))).status, 200);
  assert.equal((await restarted('/tasks/dispatch', {}, auth(aSecond))).status, 401);
  now += 61_000;
  assert.equal((await claim({ action: 'sendCode', inviteCode: unused.inviteCode }, restarted)).status, 200);
  const decliningInvite = await restarted('/pair/invite', { email: 'c@example.com' }, admin);
  const declined = await request((await decliningInvite.json()).inviteCode, 'c@example.com', restarted);
  assert.equal((await restarted('/admin/devices/decision', { deviceId: declined.deviceId, action: 'deny' }, admin)).status, 200);
  assert.deepEqual(await (await claim({ ...declined, action: 'status' }, restarted)).json(), { status: 'denied' });
  const disk = await readFile(options.statePath, 'utf8');
  for (const secret of [owner, a.deviceToken, b.deviceToken, invite.inviteCode, options.webhookUrl]) {
    assert.ok(!disk.includes(secret));
  }
  const legacyPath = join(dir, 'legacy.json');
  await writeFile(legacyPath, JSON.stringify({
    blocked: [aEmail], devices: [{ deviceId: a.deviceId, email: aEmail }, { deviceId: b.deviceId, email: bEmail }],
    invites: [{ email: aEmail }, { email: bEmail }],
  }));
  const migrated = await boot({ ...options, statePath: legacyPath });
  const migratedRows = await (await migrated('/admin/devices', undefined, admin)).json();
  assert.deepEqual(migratedRows.devices.map(row => row.deviceId), [b.deviceId]);
  const migratedRegistry = JSON.parse(await readFile(legacyPath, 'utf8'));
  assert.ok(!('blocked' in migratedRegistry));
  assert.ok(migratedRegistry.invites.every(item => item.email !== aEmail));
  assert.equal((await migrated('/pair/invite', { email: aEmail }, admin)).status, 201);
});
