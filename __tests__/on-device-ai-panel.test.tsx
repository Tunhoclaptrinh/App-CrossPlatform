import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import { GIB } from '@/services/ai/onDevice/compatibility';
import { readDeviceAiSnapshot } from '@/services/ai/onDevice/deviceProbe';
import { OnDeviceAiPanel } from '@/screens/EveSenseSettings/components/OnDeviceAiPanel/OnDeviceAiPanel';

jest.mock('@/services/ai/onDevice/deviceProbe', () => ({
  readDeviceAiSnapshot: jest.fn(),
}));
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
  expect(text()).toContain('chưa tích hợp bộ chạy model');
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
test('sufficient resources still show the runtime prerequisite and truthful text-only model details', async () => {
  await render();
  expect(text()).toContain('Đạt ngưỡng tài nguyên ban đầu');
  expect(text()).toContain('chưa tích hợp bộ chạy model');
  await press('local-ai-details');
  expect(text()).toContain('Qwen3 0.6B');
  expect(text()).toContain('chỉ xử lý chữ');
  expect(text()).toContain('chưa phải benchmark');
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
