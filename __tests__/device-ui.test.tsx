import React from 'react';
import { Alert, Linking, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { NavigationContext } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { ConnectionManager } from '@/screens/EveSenseSettings/components/ConnectionManager';
import { GatewayDeviceAdminScreen } from '@/screens/EveSenseSettings/components/ConnectionOverview/GatewayDeviceAdmin';
import { PairingSheet } from '@/screens/EveSenseSettings/components/PairingSheet';
import { ConnectionOverview } from '@/screens/EveSenseSettings/components/ConnectionOverview/ConnectionOverview';
import type { PairingPayload } from '@/services/evesense';
import type { AutomationConnection } from '@/types/evesense';
import type { GatewayDeviceAdminScreenProps } from '@/navigation/types';

declare const btoa: (value: string) => string;

const mockClaim = jest.fn();
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  claimGatewayInvite: (invite: unknown, name: unknown) => mockClaim(invite, name),
  offlineQueue: { getQueue: jest.fn(async () => []) },
  onOutboxChanged: jest.fn(() => () => undefined),
  defaultDeviceName: () => 'Google Pixel 8 · Android 16',
}));
jest.mock('@/services/evesense/dispatchHistory', () => ({ dispatchHistory: { read: jest.fn(async () => []) } }));
jest.mock('@/services/security', () => ({
  ...jest.requireActual('@/services/security'),
  saveConnectionSecrets: async (_id: string, secrets: object) => ({ ...secrets }),
  resolveConnection: async (conn: unknown) => conn,
  deleteConnectionSecrets: async () => undefined,
}));
const mockScan = jest.fn();
jest.mock('@/services/device', () => ({ ...jest.requireActual('@/services/device'), scanQrCode: () => mockScan() }));
let mockIds = 0;
jest.mock('@/utils/id', () => ({
  ...jest.requireActual('@/utils/id'),
  generateId: (prefix: string) => `${prefix}-${++mockIds}`,
}));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const NOW = '2026-12-01T08:00:00.000Z';
const gateway = (overrides: Partial<AutomationConnection> = {}): AutomationConnection => ({
  id: 'gw',
  name: 'Office Gateway',
  provider: 'gateway',
  webhookUrl: 'https://gw.example.com/v1/tasks/dispatch',
  deviceId: 'dev_1234567890abcdef',
  deviceName: 'Pixel 8 · Android 16',
  pairedAt: NOW,
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides,
});
const mockSave = jest.fn();
const mockTest = jest.fn();
const mockRemove = jest.fn();

let view: TestRenderer.ReactTestRenderer | undefined;
const settle = () => act(async () => {
  await new Promise<void>(resolve => setTimeout(() => resolve(), 0));
});
const setStore = (connections: AutomationConnection[]) =>
  useAppStore.setState({
    connections,
    quickTasks: [],
    reduceMotion: true,
    themeMode: 'light',
    saveConnection: mockSave,
    testConnection: mockTest,
    removeConnection: mockRemove,
  } as never);
async function renderManager(connections: AutomationConnection[], navigation?: React.ContextType<typeof NavigationContext>) {
  setStore(connections);
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <NavigationContext.Provider value={navigation}>
          <ConnectionManager />
        </NavigationContext.Provider>
      </SafeAreaProvider>,
    );
  });
  await settle();
}
async function renderAdmin(connection = gateway(), navigate = jest.fn()) {
  setStore([connection]);
  const navigation = { navigate, goBack: jest.fn() } as unknown as GatewayDeviceAdminScreenProps['navigation'];
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <GatewayDeviceAdminScreen navigation={navigation} route={{
          key: 'gateway-device-admin', name: 'GatewayDeviceAdmin', params: { connectionId: connection.id },
        }} />
      </SafeAreaProvider>,
    );
  });
  await settle();
}
const all = (predicate: (props: any) => boolean) => view!.root.findAll(node => predicate(node.props));
const byId = (testID: string) => all(props => props.testID === testID && typeof props.onPress === 'function')[0];
const has = (testID: string) => all(props => props.testID === testID).length > 0;
const texts = () => view!.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const content = () => texts().join(' | ');
const press = async (node: TestRenderer.ReactTestInstance) => {
  await act(async () => {
    await node.props.onPress();
  });
  await settle();
};

beforeEach(async () => {
  mockIds = 0;
  await i18n.changeLanguage('vi');
  mockSave.mockResolvedValue('gw');
  mockTest.mockResolvedValue({ success: true, message: 'pong' });
  mockRemove.mockResolvedValue(undefined);
});
afterEach(async () => {
  act(() => view?.unmount());
  view = undefined;
  await act(async () => { await useAppStore.getState().setGatewayAccount(null); });
  jest.clearAllMocks();
});
afterAll(async () => {
  await i18n.changeLanguage('vi');
});

describe('Gateway workflow details', () => {
  it('keeps the device name, selectable id and paired date in workflow details', async () => {
    await renderManager([gateway()]);
    expect(content()).not.toContain('Pixel 8 · Android 16');
    expect(has('test-connection-gw')).toBe(false);
    await press(byId('details-connection-gw'));
    expect(content()).toContain(t('evesense.device.thisDevice'));
    expect(content()).toContain('Pixel 8 · Android 16');
    const id = all(props => props.testID === 'connection-form-device-id' && props.selectable)[0];
    expect(id.props.children).toBe('dev_1234567890abcdef');
    expect(content()).toContain(t('evesense.device.pairedOn', { date: '01/12/2026' }));
  });

  it('says the name is unknown for an older pairing and hides the block for other providers', async () => {
    await renderManager([gateway({ deviceName: undefined, pairedAt: undefined }), gateway({ id: 'mk', provider: 'make', deviceId: undefined })]);
    await press(byId('details-connection-gw'));
    expect(content()).toContain(t('evesense.device.unnamed'));
    expect(has('connection-device-mk-id')).toBe(false);
    expect(texts().filter(value => value === t('evesense.device.thisDevice'))).toHaveLength(1);
  });

  it('shows only device details without editing, testing or connection status', async () => {
    await renderManager([gateway({ lastTestStatus: 'success', lastTestHttpStatus: 200, lastTestedAt: NOW })]);
    await press(byId('details-connection-gw'));
    expect(has('connection-save')).toBe(false);
    expect(has('edit-connection-gw')).toBe(false);
    expect(has('test-connection-gw')).toBe(false);
    expect(has('connection-status-gw')).toBe(false);
    expect(has('connection-form-device-id')).toBe(true);
    expect(all(props => props.testID === 'connection-form-device-id')[0].props.children).toBe('dev_1234567890abcdef');
  });

  it('groups local workflows by Gateway and exposes management only on their parent card', async () => {
    const namedWorkflow = 'workflows/3acdd761-9bff-4047-bcb2-d8432fa7bb29';
    await renderManager([
      gateway({ id: 'root', name: 'EveSense Gateway', deviceId: undefined, pairedAt: undefined }),
      gateway({ id: 'gw', name: 'Sổ thu chi', gatewaySignedOut: true }),
      gateway({ id: 'named', name: 'Biên nhận', webhookUrl: 'https://gw.example.com/' + namedWorkflow + '/v1/tasks/dispatch' }),
      gateway({ id: 'other', name: 'Việc nhà', webhookUrl: 'https://gw.example.com/proxy/v1/tasks/dispatch' }),
    ]);
    const defaultRow = all(props => props.testID === 'gateway-connection-workflow-gw')[0];
    expect(defaultRow.parent?.findAllByProps({ testID: 'gateway-connection-workflow-named' }).length).toBeGreaterThan(0);
    expect(defaultRow.parent?.findAllByProps({ testID: 'gateway-connection-workflow-other' })).toHaveLength(0);
    expect(has('gateway-admin-root')).toBe(true);
    expect(has('gateway-admin-gw')).toBe(false);
    expect(has('gateway-admin-named')).toBe(false);
    expect(has('delete-connection-gw')).toBe(true);
    expect(has('connection-status-gw')).toBe(false);
    await press(byId('details-connection-gw'));
    expect(has('connection-status-gw')).toBe(false);
    expect(has('connection-form-device-id')).toBe(true);
    expect(has('connection-save')).toBe(false);
  });
});

describe('Gateway device administration', () => {
  const signIn = async (owner = true, devices: { deviceId: string; dispatchUrl: string }[] = []) => {
    await act(async () => {
      await useAppStore.getState().setGatewayAccount({ base: 'https://gw.example.com', token: 'google-session',
        expiresAt: Date.now() + 60_000, user: { owner, email: 'account@gmail.com', id: 'account-id', name: 'Account' } }, devices);
    });
  };

  it('requires a signed-in Gateway owner and shows no admin-key input', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch');
    try {
      await renderAdmin();
      expect(has('gateway-admin-sign-in')).toBe(true);
      expect(has('gateway-admin-token')).toBe(false);
      await signIn(false);
      expect(content()).toContain(t('evesense.googleAccount.ownerRequired'));
      await press(byId('gateway-admin-load'));
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      fetch.mockRestore();
    }
  });

  it('opens app sign-in for the Gateway and updates the screen when the owner signs in', async () => {
    const navigate = jest.fn();
    const scoped = gateway({
      webhookUrl: 'https://gw.example.com/workflows/3acdd761-9bff-4047-bcb2-d8432fa7bb29/v1/tasks/dispatch',
    });
    await renderAdmin(scoped, navigate);
    await press(byId('gateway-admin-sign-in'));
    expect(navigate).toHaveBeenCalledWith('GatewayAuth', { base: 'https://gw.example.com' });
    await signIn(true, [{ deviceId: scoped.deviceId!, dispatchUrl: scoped.webhookUrl }]);
    expect(has('gateway-admin-sign-in')).toBe(false);
    expect(byId('gateway-admin-load').props.disabled).toBe(false);
  });

  it('reveals the link on share and opens the QR only when the owner taps its label', async () => {
    const qrDataUrl = 'data:image/png;base64,AA==';
    const encoded = btoa(JSON.stringify({
      v: 1, approval: 'email', invite_code: 'abcd', webhook_url: 'https://gw.example.com/v1/tasks/dispatch',
      claim_url: 'https://gw.example.com/v1/pair/claim',
    }));
    const response = (data: object) => ({ ok: true, json: async () => data }) as Response;
    const fetch = jest.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response({ devices: [] }))
      .mockResolvedValueOnce(response({ qrDataUrl, pairingUrl: 'evesense://pair?d=' + encodeURIComponent(encoded) }));
    const action = (label: string) => all(props => props.title === label && typeof props.onPress === 'function')[0];
    try {
      await renderAdmin();
      await signIn();
      await press(byId('gateway-admin-load'));
      const email = all(props => props.testID === 'gateway-admin-invite-email' && typeof props.onChangeText === 'function')[0];
      act(() => email.props.onChangeText('member@example.test'));
      await press(action(t('evesense.device.invite')));
      expect(has('gateway-invite-link')).toBe(false);
      expect(has('gateway-invite-qr')).toBe(false);
      await press(byId('gateway-show-invite'));
      expect(has('gateway-invite-link')).toBe(true);
      expect(has('gateway-invite-qr')).toBe(false);
      await press(byId('gateway-show-invite-qr'));
      expect(has('gateway-invite-qr')).toBe(true);
      await press(action(t('evesense.device.closeInviteQr')));
      expect(has('gateway-invite-qr')).toBe(false);
      expect(has('gateway-invite-link')).toBe(true);
      await press(byId('gateway-show-invite-qr'));
      expect(has('gateway-invite-qr')).toBe(true);
      expect(fetch).toHaveBeenCalledTimes(2);
    } finally {
      fetch.mockRestore();
    }
  });

  it('shows only authorized devices as active cards and confirms a device-only revoke', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch');
    const confirm = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const desktop = { deviceId: 'computer-1', deviceName: 'Office PC', deviceKind: 'computer', email: 'owner@example.test', status: 'approved' };
    const old = { deviceId: 'old-phone', deviceName: 'Old phone', status: 'approved', revokedAt: NOW };
    const expelled = { deviceId: 'expelled', deviceName: 'Expelled phone', email: 'expelled@example.test', memberBlocked: true };
    const response = (data: object) => ({ ok: true, json: async () => data }) as Response;
    fetch.mockResolvedValueOnce(response({ devices: [desktop, old, expelled] }))
      .mockResolvedValueOnce(response({ revoked: true }))
      .mockResolvedValueOnce(response({ devices: [{ ...desktop, revokedAt: NOW }, old] }));
    try {
      await renderAdmin();
      await signIn();
      await press(byId('gateway-admin-load'));
      expect(has('gateway-device-card-computer-1')).toBe(true);
      expect(has('gateway-device-card-old-phone')).toBe(false);
      expect(content()).not.toContain('expelled@example.test');
      expect(content()).toContain('owner@example.test');
      expect(content()).toContain(t('evesense.device.connectedTo', { name: 'Office Gateway' }));
      await press(byId('gateway-revoke-computer-1'));
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(confirm.mock.calls[0][1]).toContain('computer-1');
      const action = confirm.mock.calls[0][2]?.find(button => button.style === 'destructive');
      await act(async () => { await action?.onPress?.(); });
      expect(fetch).toHaveBeenNthCalledWith(2, 'https://gw.example.com/v1/admin/devices/revoke',
        expect.objectContaining({ body: JSON.stringify({ deviceId: 'computer-1' }) }));
      expect(has('gateway-device-card-computer-1')).toBe(false);
      expect(content()).toContain(t('evesense.device.deviceHistory'));
    } finally {
      confirm.mockRestore();
      fetch.mockRestore();
    }
  });

  it('opens the device management route only for eligible Gateway connections', async () => {
    const navigate = jest.fn();
    const navigation = { navigate } as unknown as React.ContextType<typeof NavigationContext>;
    await renderManager([
      gateway({ deviceId: undefined }),
      gateway({ id: 'make', provider: 'make' }),
      gateway({ id: 'unsafe', webhookUrl: 'http://public.example.com' }),
    ], navigation);
    expect(has('gateway-admin-make')).toBe(false);
    expect(has('gateway-admin-unsafe')).toBe(false);
    await press(byId('gateway-admin-gw'));
    expect(navigate).toHaveBeenCalledWith('GatewayDeviceAdmin', { connectionId: 'gw' });
    expect(has('gateway-admin-portal')).toBe(false);
  });

  it('opens the selected Gateway dashboard, including before pairing', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(undefined);
    try {
      await renderAdmin(gateway({ webhookUrl: 'https://gw.example.com:9040/private-hook?token=one', deviceId: undefined }));
      await press(byId('gateway-admin-portal'));
      expect(open).toHaveBeenCalledTimes(1);
      expect(open).toHaveBeenCalledWith('https://gw.example.com:9040/dashboard');
    } finally {
      open.mockRestore();
    }
  });

  it('opens the dashboard directly for its signed-in owner and uses the browser login for members', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const code = 'c'.repeat(43);
    const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 403 } as Response).mockResolvedValueOnce({
      ok: true, json: async () => ({ status: 'ready', code }),
    } as Response);
    try {
      await renderAdmin();
      await signIn(false);
      await press(byId('gateway-admin-portal'));
      expect(open).toHaveBeenCalledWith('https://gw.example.com/dashboard');
      expect(fetch).toHaveBeenCalledTimes(1);
      await signIn();
      await press(byId('gateway-admin-portal'));
      expect(fetch).toHaveBeenCalledWith('https://gw.example.com/v1/auth/dashboard/start', expect.objectContaining({
        method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer google-session' }),
      }));
      expect(open).toHaveBeenLastCalledWith(`https://gw.example.com/dashboard#handoff=${code}`);
    } finally {
      open.mockRestore();
      fetch.mockRestore();
    }
  });

  it('offers a selectable address if the browser cannot open the portal', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('unavailable'));
    try {
      await renderAdmin(gateway({ webhookUrl: 'http://192.168.1.20/hook' }));
      await press(byId('gateway-admin-portal'));
      expect(content()).toContain(t('evesense.device.openFailed', { url: 'http://192.168.1.20/dashboard' }));
    } finally {
      open.mockRestore();
    }
  });
});

describe('revoked device', () => {
  it('lets the workflow row re-pair a revoked device using the existing connection', async () => {
    mockScan.mockResolvedValue('evesense://pair?d=bad');
    await renderManager([gateway({ revokedAt: NOW, lastTestStatus: 'failed', lastTestCode: 'pingHttp', lastTestHttpStatus: 401 })]);
    await press(byId('repair-connection-gw'));
    expect(mockScan).toHaveBeenCalledTimes(1);
    const sheet = view!.root.findAllByType(PairingSheet)[0];
    expect(sheet.props.replaceConnectionId).toBe('gw');
    await act(async () => {
      sheet.props.onClose();
    });
    expect(view!.root.findAllByType(PairingSheet)[0].props.replaceConnectionId).toBeNull();
  });

  it('the overview marks it too', () => {
    act(() => {
      view = TestRenderer.create(<ConnectionOverview connections={[gateway({ revokedAt: NOW })]} onOpen={jest.fn()} />);
    });
    expect(content()).toContain(t('evesense.device.revokedShort'));
  });
});

describe('unpair wording', () => {
  const dialogMessage = () =>
    all(props => props.title === t('evesense.connections.deleteConfirm') && typeof props.onConfirm === 'function')[0].props.message;

  it('says the Gateway still lists a paired phone', async () => {
    await renderManager([gateway()]);
    await press(byId('delete-connection-gw'));
    expect(dialogMessage()).toContain(t('evesense.device.unpairNote'));
  });

  it('keeps the plain message for other destinations', async () => {
    await renderManager([gateway({ provider: 'make', deviceId: undefined })]);
    await press(byId('edit-connection-gw'));
    await press(byId('connection-delete'));
    expect(dialogMessage()).toBe(t('evesense.connections.deleteMessage'));
  });
});

it('omits a stored test failure from workflow details', async () => {
  await renderManager([gateway({ lastTestStatus: 'failed', lastTestMessage: 'Lỗi cũ', lastTestedAt: NOW })]);
  await press(byId('details-connection-gw'));
  expect(content()).not.toContain('Lỗi cũ');
  expect(has('test-connection-gw')).toBe(false);
  expect(has('connection-status-gw')).toBe(false);
});

describe('PairingSheet device name', () => {
  const INVITE: PairingPayload = {
    name: 'Office Gateway',
    webhookUrl: 'https://gw.example.com/v1/tasks/dispatch',
    invite: { code: 'abcd', claimUrl: 'https://gw.example.com/v1/pair/claim' },
    provider: 'gateway',
    lanHttp: false,
  };
  const renderSheet = (props: Partial<React.ComponentProps<typeof PairingSheet>> = {}) => {
    setStore([]);
    act(() => {
      view = TestRenderer.create(<PairingSheet payload={INVITE} onClose={jest.fn()} {...props} />);
    });
  };
  const nameInput = () => all(props => props.testID === 'pairing-device-name' && typeof props.onChangeText === 'function')[0];
  const connect = async () => {
    await act(async () => {
      await byId('pairing-connect').props.onPress();
    });
  };

  it('suggests the phone model, lets the user edit it and sends it with the claim', async () => {
    mockClaim.mockResolvedValue({ deviceId: 'dev-9', deviceToken: 'tok' });
    renderSheet();
    expect(nameInput().props.value).toBe('Google Pixel 8 · Android 16');
    act(() => {
      nameInput().props.onChangeText('  Máy kho 1 ');
    });
    await connect();
    expect(mockClaim).toHaveBeenCalledWith(INVITE.invite, 'Máy kho 1');
    expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({
      id: 'conn-1', deviceId: 'dev-9', deviceName: 'Máy kho 1', pairedAt: expect.any(String),
    }));
    expect(nameInput().props.editable).toBe(false);
  });

  it('re-pairing a refused connection saves onto the same id', async () => {
    mockClaim.mockResolvedValue({ deviceId: 'dev-10', deviceToken: 'tok2' });
    renderSheet({ replaceConnectionId: 'gw' });
    expect(texts()).toContain(t('evesense.device.repairNote'));
    await connect();
    expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'gw', deviceId: 'dev-10' }));
    expect(mockTest).toHaveBeenCalledWith('gw');
  });

  it('a plain webhook QR never replaces the refused connection and has no name field', async () => {
    renderSheet({
      replaceConnectionId: 'gw',
      payload: { name: 'Make', webhookUrl: 'https://hook.eu1.make.com/x', secret: 's'.repeat(43), provider: 'make', lanHttp: false },
    });
    expect(has('pairing-device-name')).toBe(false);
    await connect();
    expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'conn-1' }));
    expect(mockSave.mock.calls[0][0].deviceName).toBeUndefined();
  });

  it('saves an email invite connection only after owner approval', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch');
    const response = (data: object) => ({ ok: true, json: async () => data }) as Response;
    fetch.mockResolvedValueOnce(response({ status: 'codeSent' }))
      .mockResolvedValueOnce(response({ deviceId: 'new-device', requestToken: 'proof' }))
      .mockResolvedValueOnce(response({ status: 'pending' }))
      .mockResolvedValueOnce(response({ status: 'approved', deviceId: 'new-device', deviceToken: 'proof' }));
    try {
      renderSheet({ payload: { ...INVITE, invite: { ...INVITE.invite!, approval: 'email' } } });
      await press(byId('pairing-send-code'));
      const field = all(props => props.testID === 'pairing-email-code' && typeof props.onChangeText === 'function')[0];
      act(() => field.props.onChangeText('00123456'));
      await connect();
      expect(content()).toContain(t('evesense.pairing.pendingApproval'));
      expect(mockSave).not.toHaveBeenCalled();
      expect(mockTest).not.toHaveBeenCalled();
      await connect();
      expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ deviceId: 'new-device', payloadFormat: 'json' }));
      expect(mockTest).toHaveBeenCalledTimes(1);
      expect(mockClaim).not.toHaveBeenCalled();
    } finally {
      fetch.mockRestore();
    }
  });

  it('uses the matching Gateway Google session and waits for approval without an email code', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch');
    const response = (data: object) => ({ ok: true, json: async () => data }) as Response;
    fetch.mockResolvedValueOnce(response({ deviceId: 'google-device', requestToken: 'proof' }))
      .mockResolvedValueOnce(response({ status: 'pending' }))
      .mockResolvedValueOnce(response({ status: 'approved', deviceId: 'google-device', deviceToken: 'proof' }));
    const account = { base: 'https://other.example.com', token: 'session', expiresAt: Date.now() + 60_000,
      user: { id: 'member-id', email: 'member@gmail.com', owner: false, name: 'Member' } };
    try {
      renderSheet({ payload: { ...INVITE, invite: { ...INVITE.invite!, approval: 'google' } } });
      await act(async () => { await useAppStore.setState({ connections: [gateway({ id: 'unpaired', deviceId: undefined })] }); });
      await act(async () => { await useAppStore.getState().setGatewayAccount(account); });
      expect(has('pairing-google-sign-in')).toBe(true);
      expect(has('pairing-send-code')).toBe(false);
      expect(has('pairing-connect')).toBe(false);
      await act(async () => {
        await useAppStore.getState().setGatewayAccount({ ...account, base: 'https://gw.example.com' });
      });
      await connect();
      expect(fetch).toHaveBeenNthCalledWith(1, INVITE.invite!.claimUrl, expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer session' }),
        body: expect.stringContaining('"action":"google"'),
      }));
      expect(mockSave).not.toHaveBeenCalled();
      await connect();
      expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'unpaired', deviceId: 'google-device', payloadFormat: 'json' }));
    } finally {
      await act(async () => { await useAppStore.getState().setGatewayAccount(null); });
      fetch.mockRestore();
    }
  });
});
