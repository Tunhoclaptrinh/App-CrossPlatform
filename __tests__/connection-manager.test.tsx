import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { ConnectionManager, matchesConnection } from '@/screens/EveSenseSettings/components/ConnectionManager';
import type { AutomationConnection } from '@/types/evesense';

const mockSecurity = {
  generateSecret: jest.fn(async () => 'fresh-secret'),
  saveConnectionSecrets: jest.fn(async (_id: string, secrets: Record<string, string>) =>
    Object.fromEntries(Object.entries(secrets).map(([key, value]) => [key, value ? '__vault__' : undefined])),
  ),
  resolveConnection: jest.fn(async (conn: unknown) => conn),
  deleteConnectionSecrets: jest.fn(async (_id: string) => undefined),
};
// Wrapped in functions: jest.mock factories run before the consts above are set.
jest.mock('@/services/security', () => ({
  ...jest.requireActual('@/services/security'),
  generateSecret: () => mockSecurity.generateSecret(),
  saveConnectionSecrets: (id: string, secrets: Record<string, string>) => mockSecurity.saveConnectionSecrets(id, secrets),
  resolveConnection: (conn: unknown) => mockSecurity.resolveConnection(conn),
  deleteConnectionSecrets: (id: string) => mockSecurity.deleteConnectionSecrets(id),
}));

const mockPing = jest.fn();
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  testConnectionPing: (...args: unknown[]) => mockPing(...args),
  offlineQueue: { getQueue: jest.fn(async () => []) },
  onOutboxChanged: jest.fn(() => () => undefined),
}));
jest.mock('@/services/evesense/dispatchHistory', () => ({ dispatchHistory: { read: jest.fn(async () => []) } }));

const mockScan = jest.fn();
jest.mock('@/services/device', () => ({ ...jest.requireActual('@/services/device'), scanQrCode: () => mockScan() }));
jest.mock('@/screens/EveSenseSettings/components/PairingSheet', () => ({
  PairingSheet: (props: { payload: unknown; error: string | null }) => {
    const { Text } = require('react-native');
    return props.payload || props.error ? <Text testID="pairing-sheet">{props.error ?? 'payload'}</Text> : null;
  },
}));

const t = (key: string) => i18n.t(key);
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const NOW = new Date().toISOString();
const conn = (id: string, overrides: Partial<AutomationConnection> = {}): AutomationConnection => ({
  id,
  name: `Hook ${id}`,
  provider: 'make',
  webhookUrl: `https://hook.eu1.make.com/${id}`,
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides,
});

const store = {
  saveConnection: jest.fn(async (_input: unknown) => undefined),
  removeConnection: jest.fn(async () => undefined),
  testConnection: jest.fn(async () => ({ success: true, message: 'pong' })),
};

let view: TestRenderer.ReactTestRenderer;
const settle = () => act(async () => {
  await new Promise<void>(resolve => setTimeout(() => resolve(), 0));
});
async function render(connections: AutomationConnection[] = [], query?: string) {
  useAppStore.setState({ connections, quickTasks: [], reduceMotion: true, ...store } as never);
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ConnectionManager query={query} />
      </SafeAreaProvider>,
    );
  });
  await settle();
}
afterEach(() => {
  act(() => view?.unmount());
  jest.clearAllMocks();
});

const all = (predicate: (props: any) => boolean) => view.root.findAll(node => predicate(node.props));
const byId = (testID: string) => all(props => props.testID === testID && typeof props.onPress === 'function')[0];
const button = (title: string) => all(props => props.title === title && typeof props.onPress === 'function')[0];
const input = (label: string) => all(props => props.label === label && typeof props.onChangeText === 'function')[0];
const sheet = () => all(props => props.subtitle === t('evesense.connections.subtitle') && 'visible' in props)[0];
const dialog = (title: string) => all(props => props.title === title && typeof props.onConfirm === 'function')[0];
const text = () => JSON.stringify(view.toJSON());
const press = async (node: TestRenderer.ReactTestInstance) => {
  await act(async () => {
    await node.props.onPress();
  });
  await settle();
};
const type = (label: string, value: string) =>
  act(() => {
    input(label).props.onChangeText(value);
  });
const pickProvider = (value: string) =>
  act(() => {
    all(props => Array.isArray(props.options) && props.options.some((o: any) => o.value === 'gateway') && props.onChange)[0].props.onChange(value);
  });

describe('matchesConnection', () => {
  it('matches by name, provider name and host', () => {
    const item = conn('a', { name: 'Chi tiêu', webhookUrl: 'https://hooks.example.org/x' });
    expect(matchesConnection('', item)).toBe(true);
    expect(matchesConnection('chi tieu', item)).toBe(true);
    expect(matchesConnection('make', item)).toBe(true);
    expect(matchesConnection('example.org', item)).toBe(true);
    expect(matchesConnection('zapier', item)).toBe(false);
  });
});

describe('ConnectionManager', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  describe('empty state', () => {
    it('offers one-tap presets', async () => {
      await render();
      expect(text()).toContain(t('evesense.connections.noConnections'));
      ['Make.com', 'n8n', 'Gateway (Docker)', 'Zapier'].forEach(title => expect(button(title)).toBeDefined());
    });

    it.each([
      ['Make.com', 'Make.com Webhook', 'https://hook.eu1.make.com/'],
      ['n8n', 'n8n Workflow', 'https://n8n.example.com/webhook/'],
      ['Zapier', 'Zapier Catch Hook', 'https://hooks.zapier.com/hooks/catch/'],
    ])('%s fills a name and URL', async (preset, name, url) => {
      await render();
      await press(button(preset));
      expect(sheet().props.visible).toBe(true);
      expect(input(t('evesense.connections.name')).props.value).toBe(name);
      expect(input(t('evesense.connections.webhookUrl')).props.value).toBe(url);
    });

    it('sets up the gateway with a token header and end-to-end encryption', async () => {
      await render();
      await press(button('Gateway (Docker)'));
      expect(input(t('evesense.connections.webhookUrl')).props.value).toBe('http://10.0.2.2:4000/v1/tasks/dispatch');
      expect(input(t('evesense.connections.authHeaderKey')).props.value).toBe('x-evesense-token');
      expect(input(t('evesense.connections.e2eeKey')).props.value).toBe('fresh-secret');
    });

    it('creates a fresh signing secret', async () => {
      await render();
      await press(button('Make.com'));
      expect(all(props => props.testID === 'connection-signing-secret')[0].props.value).toBe('fresh-secret');
    });

    it('still opens when no secret can be made', async () => {
      mockSecurity.generateSecret.mockRejectedValueOnce(new Error('cryptoUnavailable'));
      await render();
      await press(button('Make.com'));
      expect(sheet().props.visible).toBe(true);
      expect(all(props => props.testID === 'connection-signing-secret')[0].props.value).toBe('');
    });
  });

  describe('switching provider in the form', () => {
    it('updates a suggested name and URL', async () => {
      await render();
      await press(button('Make.com'));
      pickProvider('n8n');
      expect(input(t('evesense.connections.name')).props.value).toBe('n8n Workflow');
      expect(input(t('evesense.connections.webhookUrl')).props.value).toBe('https://n8n.example.com/webhook/');
    });

    it('keeps what the user typed', async () => {
      await render();
      await press(button('Make.com'));
      type(t('evesense.connections.name'), 'My books');
      type(t('evesense.connections.webhookUrl'), 'https://my.server/hook');
      pickProvider('zapier');
      expect(input(t('evesense.connections.name')).props.value).toBe('My books');
      expect(input(t('evesense.connections.webhookUrl')).props.value).toBe('https://my.server/hook');
    });

    it('uses a generic name and https:// for a custom hook', async () => {
      await render();
      await press(button('Make.com'));
      pickProvider('custom');
      expect(input(t('evesense.connections.name')).props.value).toBe('Custom Webhook');
      expect(input(t('evesense.connections.webhookUrl')).props.value).toBe('https://');
    });
  });

  describe('saving', () => {
    const openMake = async () => {
      await render();
      await press(button('Make.com'));
    };
    const save = () => press(button(t('common.save')));
    const error = () => all(props => typeof props.children === 'string')
      .map(node => node.props.children)
      .find((value: string) =>
        [
          t('evesense.connections.nameRequired'),
          t('evesense.connections.urlInvalid'),
          t('evesense.connections.httpsRequired'),
          t('evesense.connections.saveError'),
        ].includes(value),
      );

    it('needs a name', async () => {
      await openMake();
      type(t('evesense.connections.name'), '   ');
      await save();
      expect(error()).toBe(t('evesense.connections.nameRequired'));
      expect(store.saveConnection).not.toHaveBeenCalled();
    });

    it.each([['ftp://x.test'], ['hook.example.com'], ['']])('refuses the URL %j', async url => {
      await openMake();
      type(t('evesense.connections.webhookUrl'), url);
      await save();
      expect(error()).toBe(t('evesense.connections.urlInvalid'));
    });

    it('requires HTTPS for a public host', async () => {
      await openMake();
      type(t('evesense.connections.webhookUrl'), 'http://hooks.example.com/x');
      await save();
      expect(error()).toBe(t('evesense.connections.httpsRequired'));
      expect(store.saveConnection).not.toHaveBeenCalled();
    });

    it('asks before saving plain HTTP on the local network', async () => {
      await openMake();
      type(t('evesense.connections.webhookUrl'), 'http://192.168.1.20:5678/hook');
      await save();
      expect(store.saveConnection).not.toHaveBeenCalled();
      const confirm = dialog(t('evesense.connections.lanHttpTitle'));
      expect(confirm.props.visible).toBe(true);
      await act(async () => {
        confirm.props.onConfirm();
      });
      await settle();
      expect(store.saveConnection).toHaveBeenCalledWith(expect.objectContaining({ webhookUrl: 'http://192.168.1.20:5678/hook' }));
    });

    it('does not save when the local-network warning is cancelled', async () => {
      await openMake();
      type(t('evesense.connections.webhookUrl'), 'http://10.0.0.5/hook');
      await save();
      act(() => {
        dialog(t('evesense.connections.lanHttpTitle')).props.onCancel();
      });
      expect(dialog(t('evesense.connections.lanHttpTitle')).props.visible).toBe(false);
      expect(store.saveConnection).not.toHaveBeenCalled();
    });

    it('keeps secrets in the vault and only markers in the store', async () => {
      await openMake();
      type(t('evesense.connections.name'), '  Books  ');
      type(t('evesense.connections.authHeaderKey'), ' x-api-key ');
      type(t('evesense.connections.authHeaderValue'), 'token-123');
      await save();
      expect(mockSecurity.saveConnectionSecrets).toHaveBeenCalledWith(expect.stringMatching(/^conn_/), {
        authHeaderValue: 'token-123',
        encryptionKey: '',
        signingSecret: 'fresh-secret',
      });
      const saved = store.saveConnection.mock.calls[0][0] as Record<string, unknown>;
      expect(saved).toMatchObject({
        name: 'Books',
        provider: 'make',
        authHeaderKey: 'x-api-key',
        authHeaderValue: '__vault__',
        signingSecret: '__vault__',
        payloadFormat: 'json',
      });
      expect(JSON.stringify(saved)).not.toContain('token-123');
    });

    it('saves multipart when switched on', async () => {
      await openMake();
      act(() => {
        all(props => props.testID === 'connection-multipart' && props.onValueChange)[0].props.onValueChange(true);
      });
      await save();
      expect(store.saveConnection).toHaveBeenCalledWith(expect.objectContaining({ payloadFormat: 'multipart' }));
    });

    it('closes the form and pings the new destination', async () => {
      await openMake();
      await save();
      expect(sheet().props.visible).toBe(false);
      expect(store.testConnection).toHaveBeenCalledWith(expect.stringMatching(/^conn_/));
    });

    it('explains a failed save in plain words', async () => {
      store.saveConnection.mockRejectedValueOnce(new Error('SQLITE_FULL'));
      await openMake();
      await save();
      expect(error()).toBe(t('evesense.connections.saveError'));
      expect(sheet().props.visible).toBe(true);
    });
  });

  describe('test ping in the form', () => {
    it('sends a signed ping with the form values', async () => {
      mockPing.mockResolvedValue({ success: true, message: 'Reached Make' });
      await render();
      await press(button('Make.com'));
      type(t('evesense.connections.authHeaderKey'), 'x-key');
      type(t('evesense.connections.authHeaderValue'), ' v ');
      await press(button(t('evesense.connections.testPing')));
      expect(mockPing).toHaveBeenCalledWith({
        provider: 'make',
        webhookUrl: 'https://hook.eu1.make.com/',
        authHeaderKey: 'x-key',
        authHeaderValue: 'v',
        signingSecret: 'fresh-secret',
      });
      expect(text()).toContain('Reached Make');
    });

    it('refuses to ping an invalid URL', async () => {
      await render();
      await press(button('Make.com'));
      type(t('evesense.connections.webhookUrl'), 'nope');
      await press(button(t('evesense.connections.testPing')));
      expect(mockPing).not.toHaveBeenCalled();
      expect(text()).toContain(t('evesense.connections.urlInvalid'));
    });

    it('shows a friendly error when the ping throws', async () => {
      mockPing.mockRejectedValue(new Error('ECONNREFUSED'));
      await render();
      await press(button('Make.com'));
      await press(button(t('evesense.connections.testPing')));
      expect(text()).toContain(t('evesense.connections.testError'));
    });
  });

  describe('existing connections', () => {
    it('lists them and filters by the search query', async () => {
      await render([conn('a', { name: 'Expenses' }), conn('b', { name: 'Stock', provider: 'n8n', webhookUrl: 'https://n8n.shop.vn/x' })], 'shop');
      expect(all(props => props.testID === 'edit-connection-b').length).toBeGreaterThan(0);
      expect(all(props => props.testID === 'edit-connection-a')).toHaveLength(0);
    });

    it('opens the form with secrets read back from the vault', async () => {
      mockSecurity.resolveConnection.mockImplementationOnce(async (stored: any) => ({ ...stored, authHeaderValue: 'real-token', signingSecret: 'real-sig' }));
      await render([conn('a', { authHeaderKey: 'x-key', authHeaderValue: '__vault__', payloadFormat: 'multipart' })]);
      await press(byId('edit-connection-a'));
      expect(input(t('evesense.connections.authHeaderValue')).props.value).toBe('real-token');
      expect(all(props => props.testID === 'connection-signing-secret')[0].props.value).toBe('real-sig');
      expect(all(props => props.testID === 'connection-multipart' && 'value' in props)[0].props.value).toBe(true);
      expect(button(t('common.delete'))).toBeDefined();
    });

    it('saves edits under the same id', async () => {
      await render([conn('a')]);
      await press(byId('edit-connection-a'));
      type(t('evesense.connections.name'), 'Renamed');
      await press(button(t('common.save')));
      expect(store.saveConnection).toHaveBeenCalledWith(expect.objectContaining({ id: 'a', name: 'Renamed' }));
    });

    it('tests a card through the store', async () => {
      await render([conn('a')]);
      await press(byId('test-connection-a'));
      expect(store.testConnection).toHaveBeenCalledWith('a');
      expect(byId('test-connection-a').props.disabled).toBeFalsy();
    });

    it('shows the last test result stored on the connection', async () => {
      await render([
        conn('a', { lastTestStatus: 'failed', lastTestedAt: NOW }),
        conn('b', { lastTestStatus: 'success', lastTestedAt: NOW }),
      ]);
      const { Text } = require('react-native');
      const health = (id: string) =>
        all(props => props.testID === `connection-health-${id}`)[0]
          .findAllByType(Text)
          .map((node: TestRenderer.ReactTestInstance) => String(node.props.children))
          .join(' ');
      expect(health('a')).not.toBe(health('b'));
    });

    it('survives a test that throws', async () => {
      store.testConnection.mockRejectedValueOnce(new Error('offline'));
      await render([conn('a')]);
      await press(byId('test-connection-a'));
      expect(byId('test-connection-a')).toBeDefined();
    });

    it('deletes after confirming and removes the secrets', async () => {
      await render([conn('a')]);
      await press(byId('edit-connection-a'));
      await press(button(t('common.delete')));
      const confirm = dialog(t('evesense.connections.deleteConfirm'));
      expect(confirm.props.visible).toBe(true);
      await act(async () => {
        await confirm.props.onConfirm();
      });
      expect(store.removeConnection).toHaveBeenCalledWith('a');
      expect(mockSecurity.deleteConnectionSecrets).toHaveBeenCalledWith('a');
      expect(sheet().props.visible).toBe(false);
    });

    it('says so when deleting fails', async () => {
      store.removeConnection.mockRejectedValueOnce(new Error('locked'));
      await render([conn('a')]);
      await press(byId('edit-connection-a'));
      await press(button(t('common.delete')));
      await act(async () => {
        await dialog(t('evesense.connections.deleteConfirm')).props.onConfirm();
      });
      expect(mockSecurity.deleteConnectionSecrets).not.toHaveBeenCalled();
      expect(text()).toContain(t('evesense.connections.deleteError'));
    });
  });

  describe('card and form layout (UI polish round)', () => {
    const { StyleSheet, Text } = require('react-native');
    const flat = (node: TestRenderer.ReactTestInstance) => StyleSheet.flatten(node.props.style) ?? {};
    const healthTexts = (id: string) =>
      all(props => props.testID === `connection-health-${id}`)[0].findAllByType(Text);

    it('a failed connection shows its whole message, a fix hint, and the test action on its own line', async () => {
      const message = 'Nơi nhận từ chối yêu cầu thử (mã 410). Hãy kiểm tra địa chỉ và khóa.';
      await render([conn('a', { lastTestStatus: 'failed', lastTestMessage: message, lastTestedAt: NOW })]);
      const [status] = healthTexts('a');
      expect(status.props.children).toBe(message);
      expect(status.props.numberOfLines).toBe(3);
      expect(text()).toContain(t('evesense.connections.health.errorHint'));
      // Stacked: status above, action right-aligned below, so neither is squeezed.
      const row = all(props => props.testID === 'connection-health-a')[0].parent!;
      expect(flat(row).flexDirection).toBe('column');
      const action = byId('test-connection-a');
      expect(action).toBeDefined();
    });

    it('a healthy connection keeps a single status line, no hint, action beside it', async () => {
      await render([conn('b', { lastTestStatus: 'success', lastTestMessage: 'Kết nối thành công (mã 200).', lastTestedAt: NOW })]);
      const [status] = healthTexts('b');
      expect(status.props.numberOfLines).toBe(1);
      expect(all(props => props.testID === 'connection-hint-b')).toHaveLength(0);
      const row = all(props => props.testID === 'connection-health-b')[0].parent!;
      expect(flat(row).flexDirection).toBe('row');
    });

    it('stacks the header and API key fields so neither placeholder is cut on a phone', async () => {
      await render([conn('a')]);
      await press(byId('edit-connection-a'));
      const key = input(t('evesense.connections.authHeaderKey'));
      const row = key.parent!.parent!;
      expect(flat(row).flexDirection).not.toBe('row');
    });

    it('draws Delete as an outlined error button, unlike the filled Save', async () => {
      await render([conn('a')]);
      await press(byId('edit-connection-a'));
      const del = byId('connection-delete');
      const save = byId('connection-save');
      expect(del.props.variant).toBe('outline');
      expect(save.props.variant).toBe('primary');
      expect(flat(del).borderColor).toBeDefined();
      expect(flat(del).backgroundColor).toBe('transparent');
    });
  });

  describe('pairing by QR', () => {
    it('opens pairing with the scanned link', async () => {
      mockScan.mockResolvedValue('evesense://pair?bad');
      await render();
      await press(byId('scan-pairing-qr'));
      expect(all(props => props.testID === 'pairing-sheet').length).toBeGreaterThan(0);
    });

    it.each([
      ['unavailable', () => mockScan.mockResolvedValue('unavailable')],
      ['an error', () => mockScan.mockRejectedValue(new Error('no camera'))],
    ])('explains when scanning is %s', async (_label, arrange) => {
      arrange();
      await render();
      await press(byId('scan-pairing-qr'));
      expect(text()).toContain(t('evesense.pairing.scanUnavailable'));
    });

    it('does nothing when the scan is cancelled', async () => {
      mockScan.mockResolvedValue(null);
      await render();
      await press(byId('scan-pairing-qr'));
      expect(all(props => props.testID === 'pairing-sheet')).toHaveLength(0);
      expect(text()).not.toContain(t('evesense.pairing.scanUnavailable'));
    });
  });
});
