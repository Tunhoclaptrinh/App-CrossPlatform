import React from 'react';
import { Platform } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import vi from '@/i18n/locales/vi.json';
import en from '@/i18n/locales/en.json';
import { useAppStore } from '@/hooks/useAppStore';
import { EveSenseSettingsScreen } from '@/screens/EveSenseSettings/EveSenseSettingsScreen';
import { SecuritySheet } from '@/screens/EveSenseSettings/components/SecuritySheet/SecuritySheet';
import { securityFacts } from '@/screens/EveSenseSettings/components/SecuritySheet/securityFacts';

jest.mock(
  '@/screens/EveSenseSettings/components/ConfigurationBackupPanel/ConfigurationBackupPanel',
  () => ({ ConfigurationBackupPanel: () => null }),
);

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
let view: TestRenderer.ReactTestRenderer;
const text = () => JSON.stringify(view.toJSON());
const find = (testID: string) =>
  view.root.findAll(node => node.props.testID === testID);
/** Opens one fact (or every fact) the way a tap does. */
async function expand(id?: string) {
  const rows = view.root.findAll(
    node =>
      typeof node.props.testID === 'string' &&
      node.props.testID.startsWith('security-fact-') &&
      (!id || node.props.testID === `security-fact-${id}`) &&
      typeof node.props.onPress === 'function',
  );
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.props.testID)) continue;
    seen.add(row.props.testID);
    await act(async () => {
      row.props.onPress();
    });
  }
}
async function render(element: React.ReactElement) {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>,
    );
  });
}
const settings = (
  <EveSenseSettingsScreen
    navigation={{ navigate: jest.fn() } as never}
    route={{} as never}
  />
);
beforeEach(async () => {
  useAppStore.setState({ connections: [], reduceMotion: true });
  await i18n.changeLanguage('vi');
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
  jest.restoreAllMocks();
});

test('every fact has text in both languages on both platforms', () => {
  for (const locale of [vi, en]) {
    for (const os of ['android', 'ios']) {
      for (const item of securityFacts(os)) {
        for (const key of [item.titleKey, item.bodyKey, item.summaryKey]) {
          const value = key
            .split('.')
            .reduce<any>((node, part) => node?.[part], locale.evesense);
          expect(typeof value).toBe('string');
        }
      }
    }
  }
});

test('Android names the Gateway connections that really have encryption on', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await render(<SecuritySheet visible onClose={jest.fn()} />);
  await expand('e2ee');
  expect(text()).toContain('Hiện chưa kết nối nào bật mã hóa.');
  await act(async () => {
    useAppStore.setState({
      connections: [
        {
          id: 'a',
          name: 'Gateway nhà',
          provider: 'gateway',
          webhookUrl: 'https://example.test/hook',
          encryptionEnabled: true,
        },
        {
          id: 'b',
          name: 'Make kho',
          provider: 'make',
          webhookUrl: 'https://example.test/make',
          encryptionEnabled: true,
        },
      ] as never,
    });
  });
  expect(text()).toContain('Đang bật mã hóa cho: Gateway nhà.');
});

test('iOS makes no signing, encryption or keystore claim', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await render(<SecuritySheet visible onClose={jest.fn()} />);
  await expand();
  expect(text()).toContain('chưa gửi được ghi nhận');
  expect(text()).not.toContain('Android Keystore');
  expect(find('security-fact-signing')).toHaveLength(0);
});

test('Settings opens the read-only sheet and header search finds its content', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await render(settings);
  expect(find('security-fact-storage')).toHaveLength(0);
  const row = find('open-security-sheet').find(
    node => typeof node.props.onPress === 'function',
  )!;
  await act(async () => row.props.onPress());
  expect(find('security-fact-storage').length).toBeGreaterThan(0);
  const [header] = view.root.findAll(
    node => typeof node.props.onSearchChange === 'function',
  );
  await act(async () => header.props.onSearchChange('keystore'));
  expect(find('open-security-sheet').length).toBeGreaterThan(0);
  await act(async () => header.props.onSearchChange('qqqzzz'));
  expect(find('open-security-sheet')).toHaveLength(0);
});

test('facts start folded to one summary line and a tap opens the full text', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await render(<SecuritySheet visible onClose={jest.fn()} />);
  expect(text()).toContain(vi.evesense.security.summary.storage);
  expect(text()).not.toContain(vi.evesense.security.items.storage.body);
  await expand('storage');
  expect(text()).toContain(vi.evesense.security.items.storage.body);
  expect(text()).not.toContain(vi.evesense.security.summary.storage);
  // Other facts stay folded.
  expect(text()).not.toContain(vi.evesense.security.items.backup.body);
  await expand('storage');
  expect(text()).toContain(vi.evesense.security.summary.storage);
});

test('the folded row says it can be opened, and says so in English too', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  await render(<SecuritySheet visible onClose={jest.fn()} />);
  const [row] = find('security-fact-sending').filter(
    node => typeof node.props.onPress === 'function',
  );
  expect(row.props.accessibilityLabel).toContain('Show details');
  expect(text()).toContain(en.evesense.security.summary.sending);
  await expand('sending');
  const [open] = find('security-fact-sending').filter(
    node => typeof node.props.onPress === 'function',
  );
  expect(open.props.accessibilityLabel).toContain('Show less');
});
