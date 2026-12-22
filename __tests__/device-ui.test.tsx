import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { ConnectionManager } from '@/screens/EveSenseSettings/components/ConnectionManager';
import { PairingSheet } from '@/screens/EveSenseSettings/components/PairingSheet';
import { ConnectionOverview } from '@/screens/EveSenseSettings/components/ConnectionOverview/ConnectionOverview';
import type { PairingPayload } from '@/services/evesense';
import type { AutomationConnection } from '@/types/evesense';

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
async function renderManager(connections: AutomationConnection[]) {
  setStore(connections);
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ConnectionManager />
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
afterEach(() => {
  act(() => view?.unmount());
  view = undefined;
  jest.clearAllMocks();
});
afterAll(async () => {
  await i18n.changeLanguage('vi');
});

describe('"Thiết bị này" on a Gateway card', () => {
  it('shows the device name, short id and paired date', async () => {
    await renderManager([gateway()]);
    expect(content()).toContain(t('evesense.device.thisDevice'));
    expect(content()).toContain('Pixel 8 · Android 16');
    const id = all(props => props.testID === 'connection-device-gw-id' && props.selectable)[0];
    expect(id.props.children).toBe('dev_1234');
    expect(content()).toContain(t('evesense.device.pairedOn', { date: '01/12/2026' }));
  });

  it('says the name is unknown for an older pairing and hides the block for other providers', async () => {
    await renderManager([gateway({ deviceName: undefined, pairedAt: undefined }), gateway({ id: 'mk', provider: 'make', deviceId: undefined })]);
    expect(content()).toContain(t('evesense.device.unnamed'));
    expect(has('connection-device-mk-id')).toBe(false);
    expect(texts().filter(value => value === t('evesense.device.thisDevice'))).toHaveLength(1);
  });

  it('shows the same block read-only in the edit form', async () => {
    await renderManager([gateway()]);
    await press(byId('edit-connection-gw'));
    expect(has('connection-form-device-id')).toBe(true);
    expect(all(props => props.testID === 'connection-form-device-id')[0].props.children).toBe('dev_1234');
  });
});

describe('revoked device', () => {
  it('shows the refusal and a re-pair action that scans with this connection as the one to replace', async () => {
    mockScan.mockResolvedValue('evesense://pair?d=bad');
    await renderManager([gateway({ revokedAt: NOW, lastTestStatus: 'failed', lastTestCode: 'pingHttp', lastTestHttpStatus: 401 })]);
    const status = all(props => props.testID === 'connection-status-gw' && typeof props.children === 'string')[0];
    expect(status.props.children).toBe(t('evesense.device.revoked'));
    expect(content()).toContain(t('evesense.device.revokedHint'));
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
    await press(byId('edit-connection-gw'));
    await press(byId('connection-delete'));
    expect(dialogMessage()).toContain(t('evesense.device.unpairNote'));
  });

  it('keeps the plain message for other destinations', async () => {
    await renderManager([gateway({ provider: 'make', deviceId: undefined })]);
    await press(byId('edit-connection-gw'));
    await press(byId('connection-delete'));
    expect(dialogMessage()).toBe(t('evesense.connections.deleteMessage'));
  });
});

describe('test result follows the language', () => {
  it('renders the stored code in English after switching', async () => {
    const stored = gateway({ lastTestStatus: 'failed', lastTestCode: 'pingHttp', lastTestHttpStatus: 404, lastTestedAt: NOW });
    await renderManager([stored]);
    const status = () => all(props => props.testID === 'connection-status-gw' && typeof props.children === 'string')[0].props.children;
    expect(status()).toBe(i18n.t('evesense.delivery.errors.pingHttp', { status: 404 }));
    await act(async () => {
      await i18n.changeLanguage('en');
    });
    expect(status()).toBe(i18n.t('evesense.delivery.errors.pingHttp', { status: 404 }));
    expect(status()).toContain('404');
  });

  it('still shows an old stored sentence', async () => {
    await renderManager([gateway({ lastTestStatus: 'failed', lastTestMessage: 'Lỗi cũ', lastTestedAt: NOW })]);
    expect(content()).toContain('Lỗi cũ');
  });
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
});
