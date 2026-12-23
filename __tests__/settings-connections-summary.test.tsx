import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { EveSenseSettingsScreen } from '@/screens/EveSenseSettings/EveSenseSettingsScreen';
import { RoutingModePicker } from '@/screens/EveSenseSettings/components/RoutingModePicker';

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
async function render(element: React.ReactElement) {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>,
    );
  });
}
const conn = (id: string, name: string, provider: string, status?: string) =>
  ({
    id,
    name,
    provider,
    webhookUrl: `https://${id}.example.com/hook`,
    lastTestStatus: status,
  }) as never;

beforeEach(async () => {
  useAppStore.setState({ connections: [], reduceMotion: true });
  await i18n.changeLanguage('vi');
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
});

test('settings shows one summary row instead of the full connection list', async () => {
  const navigate = jest.fn();
  useAppStore.setState({
    connections: [
      conn('a', 'Make.com', 'make', 'success'),
      conn('b', 'n8n', 'n8n', 'failed'),
      conn('c', 'Gateway', 'custom'),
    ],
  });
  await render(
    <EveSenseSettingsScreen
      navigation={{ navigate } as never}
      route={{} as never}
    />,
  );
  const out = text();
  expect(out).toContain('3 kết nối');
  expect(out).toContain('Make.com, n8n, Gateway · 1 cần kiểm tra');
  expect(find('settings-connection-a')).toHaveLength(0);
  expect(find('settings-add-connection')).toHaveLength(0);
  const row = find('settings-connections-summary')[0];
  await act(async () => row.props.onPress());
  expect(navigate).toHaveBeenCalledWith('AdvancedSettings');
});

test('settings invites adding a connection when there is none', async () => {
  const navigate = jest.fn();
  await render(
    <EveSenseSettingsScreen
      navigation={{ navigate } as never}
      route={{} as never}
    />,
  );
  expect(text()).toContain('Thêm kết nối');
  await act(async () =>
    find('settings-connections-summary')[0].props.onPress(),
  );
  expect(navigate).toHaveBeenCalledWith('AdvancedSettings');
});

// Hybrid sends the whole capture when a connection exists (no "hard cases only" split),
// and Cloud AI sends nothing without one: the text must say what the dispatcher does.
test('routing picker shows only the selected mode description in both languages', async () => {
  const modes = ['hybrid_auto', 'cloud_ai', 'edge_local'] as const;
  for (const [lang, hybrid, cloud, device] of [
    ['vi', 'gửi cả ghi chú lẫn ảnh tới kết nối', 'Bắt buộc có kết nối', 'Mọi thứ ở lại trên máy bạn'],
    ['en', 'sends the note and photo to your connection', 'A connection is required', 'Everything stays on your phone'],
  ]) {
    await i18n.changeLanguage(lang);
    useAppStore.setState({ routingMode: 'hybrid_auto', storeHydrationStatus: 'ready' });
    await render(<RoutingModePicker />);
    for (const [mode, description] of [[modes[0], hybrid], [modes[1], cloud], [modes[2], device]] as const) {
      await act(async () => find(`routing-mode-${mode}`)[0].props.onPress());
      expect(find(`routing-mode-description-${mode}`).length).toBeGreaterThan(0);
      expect(text()).toContain(description);
      for (const other of modes.filter(id => id !== mode)) {
        expect(find(`routing-mode-description-${other}`)).toHaveLength(0);
      }
    }
    await act(async () => view.unmount());
  }
});

test('changing the routing mode still saves it', async () => {
  const setRoutingMode = jest.fn().mockResolvedValue(undefined);
  useAppStore.setState({
    routingMode: 'hybrid_auto',
    storeHydrationStatus: 'ready',
    setRoutingMode,
  } as never);
  await render(<RoutingModePicker />);
  await act(async () => find('routing-mode-edge_local')[0].props.onPress());
  expect(setRoutingMode).toHaveBeenCalledWith('edge_local');
});

test('the Hybrid description no longer claims only photos or hard cases leave the phone', () => {
  const vi = require('@/i18n/locales/vi.json');
  const en = require('@/i18n/locales/en.json');
  expect(JSON.stringify(vi)).not.toMatch(/ảnh và nội dung khó mới gửi/);
  expect(JSON.stringify(en)).not.toMatch(/hard cases go to the cloud/);
});
