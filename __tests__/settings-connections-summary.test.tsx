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

test('routing picker describes all three modes in plain words, in both languages', async () => {
  for (const [lang, hybrid, cloud, device] of [
    ['vi', 'Đọc chữ ghi chú ngay trên máy', 'Gửi mọi thứ lên đám mây', 'Mọi thứ ở lại trên máy bạn'],
    ['en', 'Reads note text on your phone', 'Sends everything to the cloud', 'Everything stays on your phone'],
  ]) {
    await i18n.changeLanguage(lang);
    await render(<RoutingModePicker />);
    for (const id of ['hybrid_auto', 'cloud_ai', 'edge_local']) {
      expect(find(`routing-mode-description-${id}`).length).toBeGreaterThan(0);
    }
    const out = text();
    expect(out).toContain(hybrid);
    expect(out).toContain(cloud);
    expect(out).toContain(device);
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
