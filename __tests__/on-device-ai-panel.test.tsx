import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import { GIB } from '@/services/ai/onDevice/compatibility';
import { readDeviceAiSnapshot } from '@/services/ai/onDevice/deviceProbe';
import { readNativeRuntimeSnapshot } from '@/services/ai/onDevice/runtimeProbe';
import { OnDeviceAiPanel } from '@/screens/EveSenseSettings/components/OnDeviceAiPanel/OnDeviceAiPanel';

jest.mock('@/services/ai/onDevice/deviceProbe', () => ({
  readDeviceAiSnapshot: jest.fn(),
}));
jest.mock('@/services/ai/onDevice/runtimeProbe', () => ({
  readNativeRuntimeSnapshot: jest.fn(),
}));
const runtimeProbe = jest.mocked(readNativeRuntimeSnapshot);
const probe = jest.mocked(readDeviceAiSnapshot);
let view: TestRenderer.ReactTestRenderer;
const capable = () => ({
  platform: 'android' as const,
  deviceName: 'QA',
  totalMemoryBytes: 4 * GIB,
  availableMemoryBytes: 2 * GIB,
  freeDiskBytes: 4 * GIB,
  measuredAt: Date.now(),
});
const text = () => JSON.stringify(view.toJSON());
async function render() {
  await act(async () => {
    view = TestRenderer.create(<OnDeviceAiPanel />);
  });
}
async function press(id: string) {
  const button = view.root.findAll(
    node =>
      node.props.testID === id && typeof node.props.onPress === 'function',
  )[0];
  expect(button).toBeDefined();
  await act(async () => {
    await button.props.onPress();
  });
}
beforeEach(async () => {
  await i18n.changeLanguage('vi');
  useAppStore.setState({
    themeMode: 'light',
    themeStyle: 'default',
    reduceMotion: true,
  });
  probe.mockReset();
  probe.mockResolvedValue(capable());
  runtimeProbe.mockReset();
  runtimeProbe.mockResolvedValue({status: 'ready', version: '0.13.0-rc.9', backendCount: 1});
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
  jest.restoreAllMocks();
});
test('real low-RAM values produce warnings, retain the existing engine and show no installer', async () => {
  probe.mockResolvedValue({
    ...capable(),
    totalMemoryBytes: 1505432 * 1024,
    availableMemoryBytes: 457624 * 1024,
  });
  await render();
  expect(text()).toContain('1.44 GiB');
  expect(text()).toContain('Chưa đề xuất cài model AI');
  expect(text()).toContain('RAM khả dụng hiện quá thấp');
  expect(text()).toContain('Đang dùng bộ nhận diện gọn nhẹ');
  expect(text()).toContain('đã liên kết (thử nghiệm)');
  expect(text()).toContain('Chưa có model');
  expect(
    view.root.findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        /install|download/.test(node.props.testID ?? ''),
    ),
  ).toHaveLength(0);
});
test('recheck refreshes volatile memory without writing preferences or calling any endpoint', async () => {
  await render();
  const storeBefore = await AsyncStorage.getItem('@app/unified_store');
  const fetch = jest.spyOn(globalThis, 'fetch');
  probe.mockResolvedValue({ ...capable(), availableMemoryBytes: 0.5 * GIB });
  await press('recheck-local-ai');
  expect(probe).toHaveBeenCalledTimes(2);
  expect(text()).toContain('0.50 GiB');
  expect(await AsyncStorage.getItem('@app/unified_store')).toBe(storeBefore);
  expect(fetch).not.toHaveBeenCalled();
});
test('sufficient resources show a consent-gated download that never starts on its own', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch');
  await render();
  expect(text()).toContain('Đạt ngưỡng tài nguyên ban đầu');
  expect(text()).toContain('Chưa có model');
  const installButton = () =>
    view.root.findAll(
      node =>
        node.props.testID === 'install-local-model-qwen3-0.6b-q8' &&
        node.props.title !== undefined,
    )[0];
  expect(installButton().props.disabled).toBe(true);
  const consent = view.root.findAll(
    node =>
      node.props.testID === 'local-model-consent' &&
      typeof node.props.onValueChange === 'function',
  )[0];
  await act(async () => consent.props.onValueChange(true));
  expect(installButton().props.disabled).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
  await press('local-ai-details');
  expect(text()).toContain('Qwen3 0.6B');
  expect(text()).toContain('chỉ xử lý chữ');
  expect(text()).toContain('chưa phải benchmark');
});
test('a reading shown for minutes still offers its download; the installer re-measures', async () => {
  probe.mockResolvedValue({ ...capable(), measuredAt: Date.now() - 5 * 60_000 });
  await render();
  expect(
    view.root.findAll(node => node.props.testID === 'install-local-model-qwen3-0.6b-q8').length,
  ).toBeGreaterThan(0);
});

test('a missing native module reports recovery instead of claiming a working runtime', async () => {
  runtimeProbe.mockResolvedValue({status: 'unavailable', version: '0.13.0-rc.9', backendCount: 0});
  await render();
  expect(text()).toContain('Chưa khởi tạo được bộ chạy native');
  expect(text()).not.toContain('đã liên kết (thử nghiệm)');
  runtimeProbe.mockResolvedValue({status: 'ready', version: '0.13.0-rc.9', backendCount: 1});
  await press('recheck-local-ai');
  expect(text()).toContain('đã liên kết (thử nghiệm)');
});
test('probe failure is recoverable and never presents an eligible device', async () => {
  probe.mockRejectedValue(new Error('native unavailable'));
  await render();
  expect(text()).toContain('Chưa kiểm tra được cấu hình');
  expect(text()).not.toContain('Đạt ngưỡng tài nguyên');
  probe.mockResolvedValue(capable());
  await press('recheck-local-ai');
  expect(text()).toContain('Đạt ngưỡng tài nguyên ban đầu');
});
