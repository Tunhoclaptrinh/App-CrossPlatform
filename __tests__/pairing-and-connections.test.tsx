import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { Colors } from '@/constants';
import { GatewayClaimError, type PairingPayload } from '@/services/evesense';
import { PairingSheet } from '@/screens/EveSenseSettings/components/PairingSheet';
import { ConnectionOverview } from '@/screens/EveSenseSettings/components/ConnectionOverview/ConnectionOverview';
import { PROVIDERS, ProviderMark, webhookHost } from '@/screens/EveSenseSettings/components/ConnectionOverview/ProviderMark';
import type { AutomationConnection } from '@/types/evesense';

const mockClaim = jest.fn();
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  claimGatewayInvite: (invite: unknown) => mockClaim(invite),
}));
const mockSecrets = jest.fn();
jest.mock('@/services/security', () => ({
  ...jest.requireActual('@/services/security'),
  saveConnectionSecrets: (id: string, secrets: unknown) => mockSecrets(id, secrets),
}));
let mockIds = 0;
jest.mock('@/utils/id', () => ({
  ...jest.requireActual('@/utils/id'),
  generateId: (prefix: string) => `${prefix}-${++mockIds}`,
}));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const mockSaveConnection = jest.fn();
const mockTestConnection = jest.fn();

let view: TestRenderer.ReactTestRenderer | undefined;
beforeAll(async () => {
  await i18n.changeLanguage('en');
});
beforeEach(() => {
  mockIds = 0;
  useAppStore.setState({
    themeMode: 'light',
    themeStyle: 'default',
    globalContrast: 'normal',
    reduceMotion: true,
    hapticsEnabled: false,
    saveConnection: mockSaveConnection,
    testConnection: mockTestConnection,
  } as never);
  mockSaveConnection.mockResolvedValue('conn-1');
  mockTestConnection.mockResolvedValue({ success: true, message: 'pong' });
  mockSecrets.mockImplementation(async (_id: string, secrets: object) => ({ ...secrets }));
});
afterEach(() => {
  act(() => view?.unmount());
  view = undefined;
  jest.clearAllMocks();
});

const texts = () => view!.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const button = (testID: string) => view!.root.findAll(node => node.props.testID === testID && node.props.onPress)[0];
const has = (testID: string) => view!.root.findAll(node => node.props.testID === testID).length > 0;

describe('PairingSheet', () => {
  const PAYLOAD: PairingPayload = {
    name: 'Home Make',
    webhookUrl: 'https://hook.eu2.make.com/SECRETPATH?x=1',
    secret: 's'.repeat(43),
    provider: 'make',
    lanHttp: false,
  };
  const INVITE: PairingPayload = {
    name: 'Home Gateway',
    webhookUrl: 'http://192.168.1.10:4000/v1/tasks',
    invite: { code: 'abc', claimUrl: 'http://192.168.1.10:4000/claim' },
    provider: 'gateway',
    lanHttp: true,
  };
  const onClose = jest.fn();
  const element = (props: Partial<React.ComponentProps<typeof PairingSheet>> = {}) => (
    <PairingSheet payload={PAYLOAD} onClose={onClose} {...props} />
  );
  const render = (props: Partial<React.ComponentProps<typeof PairingSheet>> = {}) => {
    act(() => {
      view = TestRenderer.create(element(props));
    });
  };
  const sheet = () => view!.root.findAll(node => node.props.title === t('evesense.pairing.title') && 'visible' in node.props)[0];
  const connect = async () => {
    await act(async () => {
      await button('pairing-connect').props.onPress();
    });
  };
  const result = () => view!.root.findAll(node => node.props.testID === 'pairing-result' && typeof node.props.children === 'string')[0];

  it('is hidden with neither a payload nor an error', () => {
    render({ payload: null });
    expect(sheet().props.visible).toBe(false);
  });

  it('shows the name, the destination host only and the basic data list', () => {
    render();
    expect(sheet().props.visible).toBe(true);
    expect(texts()).toEqual(expect.arrayContaining(['Home Make', 'hook.eu2.make.com', t('evesense.pairing.dataBasic')]));
    expect(texts().join(' ')).not.toContain('SECRETPATH');
  });

  it('mentions location when the profile shares GPS', () => {
    render({ payload: { ...PAYLOAD, profile: { gps: true } } });
    expect(texts()).toContain(t('evesense.pairing.dataWithLocation'));
    expect(texts()).not.toContain(t('evesense.pairing.dataBasic'));
  });

  it('shows the invite note and the local HTTP warning for a LAN Gateway', () => {
    render({ payload: INVITE });
    expect(texts()).toEqual(expect.arrayContaining([
      t('evesense.pairing.inviteNote'),
      t('evesense.connections.lanHttpMessage'),
      '192.168.1.10:4000',
    ]));
    expect(button('pairing-connect').props.title).toBe(t('evesense.pairing.connectHttp'));
  });

  it('has neither note for a plain HTTPS webhook', () => {
    render();
    expect(texts()).not.toContain(t('evesense.pairing.inviteNote'));
    expect(texts()).not.toContain(t('evesense.connections.lanHttpMessage'));
    expect(button('pairing-connect').props.title).toBe(t('evesense.pairing.connect'));
    expect(button('pairing-close').props.title).toBe(t('common.cancel'));
  });

  it('shows a known parse error as an alert instead of the details', () => {
    render({ payload: null, error: 'expired' });
    expect(sheet().props.visible).toBe(true);
    const alert = view!.root.findAll(node => node.props.accessibilityRole === 'alert' && typeof node.props.children === 'string')[0];
    expect(alert.props.children).toBe(t('evesense.pairing.errors.expired'));
    expect(has('pairing-connect')).toBe(false);
    expect(has('pairing-close')).toBe(true);
  });

  it('falls back to "invalid payload" for an unknown error code', () => {
    render({ payload: null, error: 'somethingNew' });
    expect(texts()).toContain(t('evesense.pairing.errors.invalidPayload'));
  });

  it('prefers the error over a payload', () => {
    render({ error: 'httpPublic' });
    expect(texts()).toContain(t('evesense.pairing.errors.httpPublic'));
    expect(texts()).not.toContain('Home Make');
  });

  it('saves the webhook secret, the connection, and pings it', async () => {
    render();
    await connect();
    expect(mockClaim).not.toHaveBeenCalled();
    expect(mockSecrets).toHaveBeenCalledWith('conn-1', { signingSecret: PAYLOAD.secret });
    expect(mockSaveConnection).toHaveBeenCalledWith({
      id: 'conn-1',
      name: 'Home Make',
      provider: 'make',
      webhookUrl: PAYLOAD.webhookUrl,
      signingSecret: PAYLOAD.secret,
      pairedAt: expect.any(String),
    });
    expect(mockTestConnection).toHaveBeenCalledWith('conn-1');
  });

  it('stores the secret reference the vault returns, not the raw secret', async () => {
    mockSecrets.mockResolvedValue({ signingSecret: 'vault:ref' });
    render();
    await connect();
    expect(mockSaveConnection.mock.calls[0][0].signingSecret).toBe('vault:ref');
  });

  it('shows success, hides Connect and turns Cancel into Done', async () => {
    render();
    await connect();
    expect(result().props.children).toBe(t('evesense.pairing.connected'));
    expect(has('pairing-connect')).toBe(false);
    expect(button('pairing-close').props.title).toBe(t('evesense.pairing.done'));
  });

  it('shows the ping message when the test fails and lets the user retry', async () => {
    mockTestConnection.mockResolvedValue({ success: false, message: 'HTTP 401' });
    render();
    await connect();
    expect(result().props.children).toBe('HTTP 401');
    expect(button('pairing-connect').props.disabled).toBe(false);
    expect(button('pairing-close').props.title).toBe(t('common.cancel'));
  });

  it('only tests the saved connection again on retry', async () => {
    mockTestConnection.mockResolvedValue({ success: false, message: 'HTTP 401' });
    render();
    await connect();
    await connect();
    expect(mockSaveConnection.mock.calls.map(call => call[0].id)).toEqual(['conn-1']);
    expect(mockTestConnection.mock.calls).toEqual([['conn-1'], ['conn-1']]);
  });

  it('never claims a Gateway invite twice', async () => {
    mockClaim.mockResolvedValue({ deviceId: 'dev-1', deviceToken: 'tok' });
    mockTestConnection.mockResolvedValue({ success: false, message: 'HTTP 502' });
    render({ payload: INVITE });
    await connect();
    await connect();
    expect(mockClaim).toHaveBeenCalledTimes(1);
    expect(mockSaveConnection).toHaveBeenCalledTimes(1);
  });

  it('saves again for a new invite', async () => {
    mockTestConnection.mockResolvedValue({ success: false, message: 'HTTP 401' });
    render();
    await connect();
    act(() => {
      view!.update(element({ payload: INVITE }));
    });
    mockClaim.mockResolvedValue({ deviceId: 'dev-1', deviceToken: 'tok' });
    await connect();
    expect(mockSaveConnection).toHaveBeenCalledTimes(2);
  });

  it('trades a Gateway invite for the device token and keys', async () => {
    mockClaim.mockResolvedValue({ deviceId: 'dev-1', deviceToken: 'tok', encryptionKey: 'enc', signingSecret: 'sig' });
    render({ payload: INVITE });
    await connect();
    expect(mockClaim).toHaveBeenCalledWith(INVITE.invite);
    expect(mockSecrets).toHaveBeenCalledWith('conn-1', { signingSecret: 'sig', encryptionKey: 'enc', authHeaderValue: 'tok' });
    expect(mockSaveConnection).toHaveBeenCalledWith({
      id: 'conn-1',
      name: 'Home Gateway',
      provider: 'gateway',
      webhookUrl: INVITE.webhookUrl,
      signingSecret: 'sig',
      authHeaderKey: 'x-evesense-token',
      authHeaderValue: 'tok',
      encryptionEnabled: true,
      encryptionKey: 'enc',
      deviceId: 'dev-1',
      deviceName: expect.any(String),
      pairedAt: expect.any(String),
    });
  });

  it('leaves encryption off when the Gateway sends no key', async () => {
    mockClaim.mockResolvedValue({ deviceId: 'dev-1', deviceToken: 'tok' });
    render({ payload: INVITE });
    await connect();
    expect(mockSaveConnection.mock.calls[0][0]).toMatchObject({ encryptionEnabled: false, encryptionKey: undefined });
  });

  it('explains a refused invite with the Gateway message', async () => {
    mockClaim.mockRejectedValue(new GatewayClaimError('invite used'));
    render({ payload: INVITE });
    await connect();
    expect(result().props.children).toBe(t('evesense.pairing.claimError', { message: 'invite used' }));
    expect(mockSecrets).not.toHaveBeenCalled();
    expect(mockSaveConnection).not.toHaveBeenCalled();
  });

  it('shows a generic save error when storing the secret fails', async () => {
    mockSecrets.mockRejectedValue(new Error('keystore'));
    render();
    await connect();
    expect(result().props.children).toBe(t('evesense.pairing.saveError'));
    expect(mockSaveConnection).not.toHaveBeenCalled();
  });

  it('shows a generic save error when the ping throws', async () => {
    mockTestConnection.mockRejectedValue(new Error('boom'));
    render();
    await connect();
    expect(result().props.children).toBe(t('evesense.pairing.saveError'));
  });

  it('marks the result as a polite live region', async () => {
    render();
    await connect();
    expect(result().props.accessibilityLiveRegion).toBe('polite');
  });

  it('disables both buttons while connecting', async () => {
    let finish: (value: { success: boolean; message: string }) => void = () => undefined;
    mockTestConnection.mockReturnValue(new Promise(resolve => {
      finish = resolve;
    }));
    render();
    let pending: Promise<void> = Promise.resolve();
    await act(async () => {
      pending = button('pairing-connect').props.onPress();
    });
    expect(button('pairing-connect').props).toMatchObject({ disabled: true, loading: true });
    expect(button('pairing-close').props.disabled).toBe(true);
    await act(async () => {
      finish({ success: true, message: '' });
      await pending;
    });
    expect(button('pairing-close').props.disabled).toBe(false);
  });

  it('closes from the close button and the sheet', () => {
    render();
    act(() => {
      button('pairing-close').props.onPress();
    });
    act(() => {
      sheet().props.onClose();
    });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('clears the last result when a new code is scanned', async () => {
    mockTestConnection.mockResolvedValue({ success: false, message: 'HTTP 500' });
    render();
    await connect();
    expect(has('pairing-result')).toBe(true);
    await act(async () => {
      view!.update(element({ payload: { ...PAYLOAD, name: 'Other' } }));
    });
    expect(has('pairing-result')).toBe(false);
    expect(texts()).toContain('Other');
  });
});

describe('ConnectionOverview', () => {
  const conn = (id: string, overrides: Partial<AutomationConnection> = {}): AutomationConnection => ({
    id,
    name: `Conn ${id}`,
    provider: 'make',
    webhookUrl: 'https://hook.eu2.make.com/SECRET',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    ...overrides,
  } as AutomationConnection);
  const onOpen = jest.fn();
  const render = (connections: AutomationConnection[]) => {
    act(() => {
      view = TestRenderer.create(<ConnectionOverview connections={connections} onOpen={onOpen} />);
    });
  };
  const card = (id: string) => button(`settings-connection-${id}`);

  it('shows only the add button with no connections', () => {
    render([]);
    expect(view!.root.findAll(node => typeof node.props.testID === 'string' && node.props.testID.startsWith('settings-connection-'))).toHaveLength(0);
    expect(button('settings-add-connection').props.accessibilityLabel).toBe(t('evesense.settings.addConnection'));
    expect(texts()).toContain(t('evesense.settings.addConnection'));
  });

  it('draws one card per connection, in order', () => {
    render([conn('a'), conn('b'), conn('c')]);
    const ids = [...new Set(view!.root.findAll(node => typeof node.props.testID === 'string' && node.props.testID.startsWith('settings-connection-')).map(node => node.props.testID))];
    expect(ids).toEqual(['settings-connection-a', 'settings-connection-b', 'settings-connection-c']);
  });

  it('shows the provider and host but never the webhook path', () => {
    render([conn('a')]);
    expect(texts()).toEqual(expect.arrayContaining(['Conn a', 'Make.com · hook.eu2.make.com', 'M']));
    expect(texts().join(' ')).not.toContain('SECRET');
  });

  it('reads name, detail and test state in one label', () => {
    render([conn('a', { lastTestStatus: 'success' })]);
    expect(card('a').props.accessibilityLabel).toBe(`Conn a, Make.com · hook.eu2.make.com, ${t('evesense.settings.connectionState.success')}`);
  });

  it.each([
    ['success', 'success'],
    ['failed', 'failed'],
    [undefined, 'untested'],
  ] as const)('shows the %s test state as "%s"', (status, state) => {
    render([conn('a', { lastTestStatus: status })]);
    expect(texts()).toContain(t(`evesense.settings.connectionState.${state}`));
  });

  it('colours the status dot by test state', () => {
    render([conn('a', { lastTestStatus: 'failed' }), conn('b', { lastTestStatus: 'success' }), conn('c')]);
    const dots = view!.root.findAll(node => (node.type as unknown) === 'View' && Array.isArray(node.props.style) && node.props.style.length === 2 && node.props.style[1]?.backgroundColor);
    expect(dots.map(node => node.props.style[1].backgroundColor)).toEqual([Colors.light.errorText, Colors.light.successText, Colors.light.textSecondary]);
  });

  it('falls back to the Webhook mark for an unknown provider', () => {
    render([conn('a', { provider: 'mystery' as never })]);
    expect(texts()).toEqual(expect.arrayContaining(['{ }', 'Webhook · hook.eu2.make.com']));
  });

  it('shows only the provider when the URL has no host', () => {
    render([conn('a', { provider: 'device', webhookUrl: '' })]);
    expect(texts()).toContain('Device');
    expect(texts()).not.toContain('Device · ');
  });

  it('opens the connection manager from a card and from add', () => {
    render([conn('a')]);
    act(() => {
      card('a').props.onPress();
    });
    act(() => {
      button('settings-add-connection').props.onPress();
    });
    expect(onOpen).toHaveBeenCalledTimes(2);
  });
});

describe('ProviderMark and webhookHost', () => {
  it.each(Object.entries(PROVIDERS))('draws the %s monogram', (provider, { mark }) => {
    act(() => {
      view = TestRenderer.create(<ProviderMark provider={provider as never} />);
    });
    expect(texts()).toEqual([mark]);
  });

  it('strips credentials, path, query and fragment', () => {
    expect(webhookHost('  https://u:p@n8n.example.com:5678/webhook/abc#x ')).toBe('n8n.example.com:5678');
    expect(webhookHost('HTTPS://Example.com?token=1')).toBe('Example.com');
  });

  it('returns nothing for text that is not a URL', () => {
    expect(webhookHost('hook.example.com/path')).toBe('');
    expect(webhookHost('not a url')).toBe('');
  });
});
