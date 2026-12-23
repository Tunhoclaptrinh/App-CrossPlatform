import { AdminAccessDenied, createGatewayInvite, gatewayAdminBase, listGatewayDevices, revokeGatewayDevice } from '@/services/evesense/gatewayAdmin';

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
