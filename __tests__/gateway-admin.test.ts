import { AdminAccessDenied, createGatewayInvite, gatewayAdminBase, listGatewayDevices, revokeGatewayDevice } from '@/services/evesense/gatewayAdmin';
import { accountForGateway, gatewayDashboardUrl, listGatewayWorkflows } from '@/services/evesense/gatewayAccount';
import { requestGoogleApproval } from '@/services/evesense/gatewayMembership';

const base = 'https://office.example/team';
const signal = new AbortController().signal;
declare const btoa: (data: string) => string;
const original = globalThis.fetch;
const http = jest.fn();
beforeEach(() => { globalThis.fetch = http; http.mockReset(); });
afterEach(() => { globalThis.fetch = original; });
const ok = (data: unknown) => ({ ok: true, status: 200, json: async () => data });

it('derives a scoped HTTPS base only from recognised Gateway addresses', () => {
  expect(gatewayAdminBase(base + '/v1/tasks/dispatch?secret=x')).toBe(base);
  for (const url of ['https://user:pass@example.com', 'https://host/other', 'http://localhost', 'https://host/../v1/tasks/dispatch']) {
    expect(gatewayAdminBase(url)).toBeUndefined();
  }
});

it('asks the selected Gateway to authorize a scoped browser handoff using the active app session', async () => {
  const workflow = '01234567-89ab-4def-8123-123456789abc';
  const dashboard = `${base}/workflows/${workflow}/dashboard`;
  const account = { base, token: 'app-session-token', expiresAt: Date.now() + 60_000,
    user: { id: 'owner', email: 'owner@gmail.com', name: 'Owner', owner: false } };
  await expect(gatewayDashboardUrl(dashboard, null)).resolves.toBe(dashboard);
  await expect(gatewayDashboardUrl('https://other.example/dashboard', account)).resolves.toBe('https://other.example/dashboard');
  expect(http).not.toHaveBeenCalled();
  const code = 'c'.repeat(43);
  http.mockResolvedValueOnce(ok({ status: 'ready', code }));
  await expect(gatewayDashboardUrl(dashboard, account)).resolves.toBe(`${base}/dashboard?workflow=${workflow}#handoff=${code}`);
  expect(http).toHaveBeenCalledWith(base + '/v1/auth/dashboard/start', expect.objectContaining({
    method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer app-session-token' }),
  }));
  http.mockResolvedValueOnce({ ok: false, status: 403 });
  await expect(gatewayDashboardUrl(dashboard, account)).rejects.toThrow('gatewayAuth');
});

it('identifies same-name devices separately and revokes only the selected ID', async () => {
  http.mockResolvedValueOnce(ok({ devices: [{ deviceName: 'Pixel', deviceId: 'a' }, { name: 'Pixel', id: 'b', revokedAt: 'today' }] }))
    .mockResolvedValueOnce(ok(null));
  const rows = await listGatewayDevices(base, 'owner', signal);
  expect(rows).toEqual([{ id: 'a', name: 'Pixel', revoked: false }, { id: 'b', name: 'Pixel', revoked: true }]);
  await revokeGatewayDevice(base, 'owner', rows[0].id, signal);
  expect(http).toHaveBeenLastCalledWith(base + '/v1/admin/devices/revoke', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ deviceId: 'a' }), headers: expect.objectContaining({ Authorization: 'Bearer owner' }),
  }));
});

it('rejects missing rights and ambiguous IDs', async () => {
  http.mockResolvedValueOnce({ ok: false, status: 403 }).mockResolvedValueOnce(ok([{ id: 'a' }, { id: 'a' }]));
  await expect(listGatewayDevices(base, 'member', signal)).rejects.toThrow(AdminAccessDenied);
  await expect(listGatewayDevices(base, 'owner', signal)).rejects.toThrow('invalidDeviceId');
});

it('shares only claimable invitations for the selected Gateway', async () => {
  const invite = (host: string) => 'evesense://pair?d=' + encodeURIComponent(btoa(JSON.stringify({
    v: 1, approval: 'email', invite_code: 'abc123', webhook_url: host + '/v1/tasks/dispatch', claim_url: host + '/v1/pair/claim',
  })));
  const qrDataUrl = 'data:image/png;base64,AA==';
  http.mockResolvedValueOnce(ok({ pairingUrl: invite(base), qrDataUrl })).mockResolvedValueOnce(ok({ pairingUrl: invite('https://other.example') }));
  await expect(createGatewayInvite(base, 'owner', signal, 'member@example.com')).resolves.toEqual({ pairingUrl: invite(base), qrDataUrl });
  await expect(createGatewayInvite(base, 'owner', signal, 'member@example.com')).rejects.toThrow();
});

it('reuses the Google account across workflows on the same Gateway and joins directly by Gmail', async () => {
  const id = '01234567-89ab-4def-8123-123456789abc';
  const scoped = base + '/workflows/' + id;
  const dispatchUrl = scoped + '/v1/tasks/dispatch';
  const account = { base, token: 'session', expiresAt: Date.now() + 60_000,
    user: { id: 'account', email: 'member@gmail.com', name: 'Member', owner: false } };
  const workflow = { id, dispatchUrl, name: 'Inventory', access: 'invited' };
  expect(accountForGateway(account, scoped)).toBe(account);
  expect(accountForGateway(account, 'https://other.example/team/workflows/' + id)).toBeNull();
  http.mockResolvedValueOnce(ok({ workflows: [workflow] }))
    .mockResolvedValueOnce(ok({ deviceId: 'device', requestToken: 'proof' }));
  await expect(listGatewayWorkflows(account, signal)).resolves.toEqual([workflow]);
  await requestGoogleApproval({ approval: 'google', code: '', direct: true, claimUrl: scoped + '/v1/pair/claim' }, account.token);
  expect(http).toHaveBeenLastCalledWith(scoped + '/v1/pair/claim', expect.objectContaining({
    headers: expect.objectContaining({ Authorization: 'Bearer session' }),
    body: expect.stringContaining('"action":"googleJoin"'),
  }));
  http.mockResolvedValueOnce(ok({ workflows: [{ ...workflow, dispatchUrl: 'https://other.example/v1/tasks/dispatch' }] }));
  await expect(listGatewayWorkflows(account, signal)).rejects.toThrow('gatewayWorkflows');
});
