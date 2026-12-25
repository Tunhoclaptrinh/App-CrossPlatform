import React from 'react';
import { StyleSheet, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { QuickTaskEditorScreen } from '@/screens/QuickTaskEditor/QuickTaskEditorScreen';
import type { AutomationConnection, EveSenseTemplateId, QuickTask } from '@/types/evesense';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'), usePreventRemove: jest.fn(),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, left: 0, right: 0, bottom: 0 } };
const connection: AutomationConnection = {
  id: 'ai-n8n', name: 'AI của tôi', provider: 'n8n', webhookUrl: 'https://automation.example.com/webhook/test',
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
};
const task: QuickTask = {
  id: 'existing-ai', templateId: 'utility_bill', templateVersion: 1, name: 'Hóa đơn nhà tôi', connectionId: connection.id,
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false,
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
};
let view: TestRenderer.ReactTestRenderer;
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
const button = (id: string) => nodes(id).find(node => typeof node.props.onPress === 'function')!;
const dialog = () => view.root.findAll(node => node.props.visible === true && node.props.message === i18n.t('evesense.editor.saveWithoutDestination'))[0];
async function press(id: string) { await act(async () => button(id).props.onPress()); }
async function type(id: string, value: string) {
  await act(async () => nodes(id).find(node => typeof node.props.onChangeText === 'function')!.props.onChangeText(value));
}
async function mount(templateId: EveSenseTemplateId = 'utility_bill', existing?: QuickTask) {
  if (existing) useAppStore.setState({ quickTasks: [existing] });
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <QuickTaskEditorScreen
          navigation={{ goBack: jest.fn(), navigate: jest.fn(), dispatch: jest.fn(), popTo: jest.fn() } as never}
          route={{ params: { templateId, taskId: existing?.id } } as never}
        />
      </SafeAreaProvider>,
    );
  });
}
beforeEach(async () => {
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  useAppStore.setState({ quickTasks: [], connections: [], storeHydrationStatus: 'ready', themeMode: 'light', themeStyle: 'default' });
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network disabled'));
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

test.each<EveSenseTemplateId>(['utility_bill', 'ai_invoice', 'shared_savings'])('%s warns inline and asks before saving without a destination', async templateId => {
  await mount(templateId);
  const notice = nodes('ai-needs-connection')[0];
  const text = notice.findAllByType(Text).find(node => node.props.children === i18n.t('evesense.editor.aiNeedsConnection'))!;
  expect(StyleSheet.flatten(text.props.style).color).toBeTruthy();
  expect(button('save-quick-task').props.disabled).toBeFalsy();
  await press('save-quick-task');
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
  expect(dialog().props).toMatchObject({ confirmText: 'Vẫn lưu', cancelText: 'Thêm nơi gửi', destructive: false });
  await act(async () => dialog().props.onConfirm());
  expect(useAppStore.getState().quickTasks).toHaveLength(1);
  expect(useAppStore.getState().quickTasks[0].connectionId).toBeUndefined();
});

test('Add a destination keeps the draft and allows selecting a connection before saving directly', async () => {
  await mount();
  await type('quick-task-name', 'Tác vụ AI chưa cấu hình');
  await press('save-quick-task');
  await act(async () => dialog().props.onCancel());
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
  expect(nodes('quick-task-name')[0].props.value).toBe('Tác vụ AI chưa cấu hình');
  await act(async () => { await useAppStore.setState({ connections: [connection] }); });
  const select = view.root.findAll(node => node.props.label === i18n.t('evesense.connections.destination') && typeof node.props.onSelect === 'function')[0];
  await act(async () => select.props.onSelect(connection.id));
  expect(nodes('ai-needs-connection')).toHaveLength(0);
  await press('save-quick-task');
  expect(dialog()).toBeUndefined();
  expect(useAppStore.getState().quickTasks[0]).toMatchObject({ name: 'Tác vụ AI chưa cấu hình', connectionId: connection.id });
});

test('a preselected Gateway destination saves directly', async () => {
  const gateway = { ...connection, id: 'ai-gateway', provider: 'gateway' as const, deviceId: 'phone' };
  useAppStore.setState({ connections: [connection, gateway] });
  await mount();
  await press('save-quick-task');
  expect(dialog()).toBeUndefined();
  expect(useAppStore.getState().quickTasks[0].connectionId).toBe(gateway.id);
});

test('an n8n webhook is not preselected: it serves one workflow, so the paste field shows', async () => {
  useAppStore.setState({ connections: [connection] });
  await mount();
  expect(nodes('quick-task-webhook').length).toBeGreaterThan(0);
});

test.each(['blank', 'device', 'removed'])('a %s destination still requires consent', async kind => {
  useAppStore.setState({ connections: kind === 'removed' ? [] : [{ ...connection, ...(kind === 'blank' ? { webhookUrl: '  ' } : { provider: 'device' as const }) }] });
  await mount('utility_bill', task);
  expect(nodes('quick-task-webhook').length).toBeGreaterThan(0);
  await press('save-quick-task');
  expect(dialog()).toBeDefined();
  expect(useAppStore.getState().quickTasks).toEqual([task]);
});

test('a pasted HTTPS webhook removes the warning and saves directly', async () => {
  await mount();
  await type('quick-task-webhook', 'https://hook.eu1.make.com/example');
  expect(nodes('ai-needs-connection')).toHaveLength(0);
  await press('save-quick-task');
  expect(dialog()).toBeUndefined();
  const saved = useAppStore.getState().quickTasks[0];
  expect(saved.connectionId).toBeDefined();
  expect(useAppStore.getState().connections.find(item => item.id === saved.connectionId)?.webhookUrl).toBe('https://hook.eu1.make.com/example');
});

test('invalid HTTPS input keeps the validation error and does not ask to save locally', async () => {
  await mount();
  await type('quick-task-webhook', 'http://example.com/webhook');
  await press('save-quick-task');
  expect(nodes('quick-task-webhook')[0].props.error).toBe(i18n.t('evesense.connections.urlInvalid'));
  expect(dialog()).toBeUndefined();
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
});

test('the confirmation and inline error have English copy', async () => {
  await i18n.changeLanguage('en');
  await mount();
  await press('save-quick-task');
  expect(dialog().props.message).toBe('This task has no destination. Data will only be saved on this device. Save anyway?');
  expect(dialog().props.cancelText).toBe('Add a destination');
});
