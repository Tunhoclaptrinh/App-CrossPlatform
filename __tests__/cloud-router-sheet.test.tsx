import React, { useState } from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { MultimodalDialogueSheet, type MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { captureRoutingMode, destinationForPickedTask, resolveCaptureConnection } from '@/screens/EveSenseHome/captureDestination';
import type { CaptureDraft } from '@/screens/EveSenseHome/types';
import type { AutomationConnection, QuickTask, RoutingMode } from '@/types/evesense';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import { clearRouterKey, saveRouterKey } from '@/services/ai/cloudRouter';

const mockSpeak = jest.fn();
jest.mock('@/services/device', () => ({ ...jest.requireActual('@/services/device'), speak: (...args: unknown[]) => mockSpeak(...args) }));

const n8n: AutomationConnection = {
  id: 'conn-n8n', name: 'n8n nhà', provider: 'n8n', webhookUrl: 'https://automation.example.com/webhook/n8n', createdAt: '', updatedAt: '',
} as AutomationConnection;
const make: AutomationConnection = {
  id: 'conn-make', name: 'Make lịch', provider: 'make', webhookUrl: 'https://hook.make.com/abc', createdAt: '', updatedAt: '',
} as AutomationConnection;
const expense: QuickTask = {
  id: 'task-exp', templateId: 'expense', templateVersion: 1, name: 'Chi tiêu nhà', connectionId: n8n.id,
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true,
  createdAt: '2026-12-11T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z',
};
const calendar: QuickTask = { ...expense, id: 'task-cal', templateId: 'calendar', name: 'Lịch hẹn', connectionId: make.id };
/** What the chat opens with from the main button: a capture, not one of the user's tasks. */
const blank: QuickTask = { ...expense, id: 'capture-1', name: 'Tự động', connectionId: undefined };

const answer = (changes: Record<string, unknown>) => ({
  action: 'none', task_id: null, confidence: 0, fields: [], missing: [], question: null,
  ask_field: null, options: [], reply: null, language: 'vi', ...changes,
});
const fetchMock = jest.fn();
const respond = (...answers: Record<string, unknown>[]) => {
  for (const item of answers) {
    fetchMock.mockImplementationOnce(async () => ({
      ok: true, status: 200,
      json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(answer(item)) } }] }),
    }));
  }
};
const sentBody = (index: number) => JSON.parse(JSON.parse(fetchMock.mock.calls[index][1].body).messages[1].content);

let view: TestRenderer.ReactTestRenderer;
const dispatch = jest.fn<Promise<void>, [CaptureDraft]>();
const draftChange = jest.fn<void, [CaptureDraft]>();
const pick = jest.fn();
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id && typeof node.props.onPress === 'function');
const press = async (id: string) => { await act(async () => { await nodes(id)[0].props.onPress(); }); };
const shows = (id: string) => view.root.findAll(node => node.props.testID === id).length > 0;
const text = () => JSON.stringify(view.toJSON());
const wait = (ms: number) => act(async () => { await new Promise<void>(resolve => setTimeout(() => resolve(), ms)); });
const latest = () => draftChange.mock.calls.at(-1)![0];

/** The chat with the same task/destination rules the Home screen uses. */
function Harness({ mode, start = blank, ...rest }: { mode: RoutingMode; start?: QuickTask } & Partial<MultimodalDialogueSheetProps>) {
  const [selected, setSelected] = useState<QuickTask | null>(start);
  const [destinationId, setDestinationId] = useState<string>();
  const chatMode = captureRoutingMode(mode, destinationId);
  const tasks = useAppStore(state => state.quickTasks);
  const bound = resolveCaptureConnection({ mode: chatMode, destinationId, selectedTask: selected, tasks, connections: [n8n, make] });
  return (
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
      <MultimodalDialogueSheet
        visible onClose={jest.fn()} selectedTask={selected} activeProfileLabel={selected?.name ?? ''} activeProfileColor="#000000"
        boundConnection={bound} destinationLabel={bound?.name ?? 'Trên máy'} routingMode={chatMode} inferredIntent="auto"
        connections={[n8n, make]} isTransmitting={false} transmissionFeedback={{ type: 'idle', message: '' }}
        onDraftChange={draftChange} onConfirmDispatch={dispatch}
        onPickTask={task => {
          pick(task);
          setSelected(current => current && { ...task, id: current.id });
          setDestinationId(destinationForPickedTask(mode, task));
        }}
        {...rest}
      />
    </SafeAreaProvider>
  );
}
async function mount(mode: RoutingMode = 'cloud_ai', extra: Partial<React.ComponentProps<typeof Harness>> = {}) {
  await act(async () => { view = TestRenderer.create(<Harness mode={mode} {...extra} />); });
  // The key is read from the vault when the chat opens.
  await wait(0);
}
async function commit(value: string) {
  const input = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => { input.props.onChangeText(value); });
  await press('chat-add-note');
  await wait(700);
}

beforeEach(async () => {
  await i18n.changeLanguage('vi');
  useAppStore.setState({ quickTasks: [expense, calendar], cloudRouterEnabled: true, routingMode: 'cloud_ai' });
  await saveRouterKey('sk-test-key-abcd');
  fetchMock.mockReset();
  jest.spyOn(globalThis, 'fetch').mockImplementation(fetchMock);
  dispatch.mockReset().mockResolvedValue(undefined);
  draftChange.mockClear();
  pick.mockClear();
  jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
  jest.spyOn(captureDrafts, 'list').mockResolvedValue([]);
});
afterEach(async () => {
  await act(async () => view?.unmount());
  await clearRouterKey();
  useAppStore.setState({ cloudRouterEnabled: false, routingMode: 'hybrid_auto' });
  jest.restoreAllMocks();
});

test('a greeting gets a reply bubble with task chips; no draft and no Send', async () => {
  mockSpeak.mockReset().mockResolvedValue('unavailable');
  useAppStore.setState({ voiceSettings: { ...useAppStore.getState().voiceSettings, autoReadResponses: true } });
  respond({ action: 'chat', reply: 'Chào bạn! Bạn có thể ghi một khoản chi hoặc một lịch hẹn.', options: ['Chi tiêu nhà', 'Lịch hẹn'] });
  await mount();
  await commit('chào em');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0][0]).toBe('https://api.openai.com/v1/chat/completions');
  expect(sentBody(0).capture.text).toBe('chào em');
  expect(shows('cloud-router-reply')).toBe(true);
  expect(text()).toContain('Chào bạn! Bạn có thể ghi một khoản chi hoặc một lịch hẹn.');
  expect(shows('cloud-router-start-0')).toBe(true);
  expect(shows('cloud-router-start-2')).toBe(false);
  expect(shows('confirm-capture')).toBe(false);
  expect(mockSpeak).toHaveBeenCalledWith('Chào bạn! Bạn có thể ghi một khoản chi hoặc một lịch hẹn.', expect.anything(), expect.anything(), 'vi-VN');
  // A chip starts that task; the greeting is not kept as capture content.
  await press('cloud-router-start-1');
  expect(pick).toHaveBeenCalledWith(calendar);
  expect(latest().note).toBe('');
  expect(dispatch).not.toHaveBeenCalled();
});

test('a clear capture picks the task through the manual path, so the destination follows its connection, and prefills', async () => {
  respond({
    action: 'route', task_id: 'task-exp', confidence: 0.95,
    fields: [{ key: 'total', value: '45000', evidence: '45k' }, { key: 'merchant', value: 'Highlands', evidence: 'highlands' }],
  });
  await mount();
  await commit('cafe highlands 45k');
  expect(pick).toHaveBeenCalledWith(expense);
  await wait(0);
  expect(text()).toContain(i18n.t('evesense.cloudRouter.picked', { task: 'Chi tiêu nhà', destination: 'n8n nhà' }));
  const total = latest().fields?.workflow?.find(field => field.key === 'total');
  expect(total).toMatchObject({ value: '45000' });
  expect(total?.edited).toBeFalsy();
  expect(latest().fields?.workflow?.find(field => field.key === 'merchant')?.value).toBe('Highlands');
  // "Change" lists the tasks; picking one is the user's choice.
  respond({ action: 'route', task_id: 'task-cal', confidence: 1 });
  await press('cloud-router-change');
  await press('cloud-router-option-1');
  expect(pick).toHaveBeenLastCalledWith(calendar);
  expect(text()).toContain('Make lịch');
  expect(dispatch).not.toHaveBeenCalled();
});

test('a task the user opened is never replaced and is sent as selected', async () => {
  respond({ action: 'route', task_id: 'task-cal', confidence: 0.99 });
  await mount('cloud_ai', { start: expense });
  await commit('mai 9h gặp anh Nam');
  expect(sentBody(0).selected_task_id).toBe('task-exp');
  expect(pick).not.toHaveBeenCalled();
  expect(shows('cloud-router-picked')).toBe(false);
});

test('a question is answered with a tap, recorded in the conversation, and the router reads again; Send is not blocked', async () => {
  respond(
    { action: 'ask', task_id: null, confidence: 0.5, question: 'Bạn muốn lưu thành lịch hẹn hay khoản chi?', options: ['Lịch hẹn', 'Chi tiêu nhà'] },
    { action: 'route', task_id: 'task-cal', confidence: 1 },
  );
  await mount('hybrid_auto');
  await commit('mai 9h gặp anh Nam ở Highlands, nhớ trả 200k');
  expect(text()).toContain('Bạn muốn lưu thành lịch hẹn hay khoản chi?');
  // Two tasks and "skip".
  expect(shows('cloud-router-option-2')).toBe(true);
  expect(shows('cloud-router-option-3')).toBe(false);
  expect(nodes('confirm-capture')[0].props.disabled).toBe(false);
  await press('cloud-router-option-0');
  expect(pick).toHaveBeenCalledWith(calendar);
  expect(shows('local-answer')).toBe(true);
  await wait(700);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(sentBody(1).conversation).toEqual([
    { role: 'assistant', text: 'Bạn muốn lưu thành lịch hẹn hay khoản chi?' },
    { role: 'user', text: 'Lịch hẹn' },
  ]);
  expect(sentBody(1).selected_task_id).toBe('task-cal');
  expect(dispatch).not.toHaveBeenCalled();
});

test('a field question fills the field; skipping is written as skipped', async () => {
  respond(
    { action: 'ask', task_id: 'task-exp', confidence: 0.9, missing: ['total'], question: 'Tổng khoản này là bao nhiêu?', ask_field: 'total', options: ['120000', '35000', '155000', '999000'] },
    { action: 'ask', task_id: 'task-exp', confidence: 0.9, question: 'Ở đâu?', ask_field: 'merchant', options: [] },
  );
  await mount();
  await commit('đi chợ hết 120k với 35k gửi xe');
  expect(pick).toHaveBeenCalledWith(expense);
  expect(text()).toContain('155.000 đ');
  expect(text()).not.toContain('999.000');
  await press('cloud-router-option-2');
  expect(latest().fields?.amount).toBe('155000');
  await wait(700);
  expect(sentBody(1).conversation.at(-1)).toEqual({ role: 'user', text: '155000' });
  // The second question offers only "skip".
  await press('cloud-router-option-0');
  respond({ action: 'route', task_id: 'task-exp', confidence: 1 });
  await wait(700);
  expect(sentBody(2).conversation.at(-1)).toEqual({ role: 'user', text: 'skipped' });
  expect(dispatch).not.toHaveBeenCalled();
});

test('an invalid key falls back to the on-device reading with a one-line notice', async () => {
  fetchMock.mockImplementation(async () => ({ ok: false, status: 401, json: async () => ({}) }));
  await mount('hybrid_auto', { start: expense });
  await commit('Ăn trưa 65.000đ');
  expect(text()).toContain(i18n.t('evesense.cloudRouter.invalidKey'));
  await wait(900);
  expect(latest().fields?.workflow?.find(field => field.key === 'total')?.value).toBe('65000');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(dispatch).not.toHaveBeenCalled();
});

test('"Picking the flow" can be stopped', async () => {
  fetchMock.mockImplementation((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(new Error('AbortError')));
  }));
  await mount();
  await commit('cafe 45k');
  expect(shows('cloud-router-running')).toBe(true);
  expect(text()).toContain(i18n.t('evesense.cloudRouter.running'));
  await press('cloud-router-stop');
  expect(shows('cloud-router-running')).toBe(false);
});

test('On device never calls the router, even with a key and the switch on', async () => {
  useAppStore.setState({ routingMode: 'edge_local' });
  await mount('edge_local');
  await commit('cafe 45k');
  await wait(300);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('a capture let out of "On device" for one connection still never calls the router', async () => {
  useAppStore.setState({ routingMode: 'edge_local' });
  // The chat itself runs as Hybrid for this one capture.
  await mount('edge_local', { routingMode: 'hybrid_auto' });
  await commit('cafe 45k');
  expect(fetchMock).not.toHaveBeenCalled();
});

test('switched off or without a key, nothing is fetched', async () => {
  useAppStore.setState({ cloudRouterEnabled: false });
  await mount();
  await commit('cafe 45k');
  expect(fetchMock).not.toHaveBeenCalled();
  await act(async () => view.unmount());
  useAppStore.setState({ cloudRouterEnabled: true });
  await clearRouterKey();
  await mount();
  await commit('cafe 45k');
  expect(fetchMock).not.toHaveBeenCalled();
});

test('typing alone never calls it; a committed note does', async () => {
  respond({ action: 'none' });
  await mount();
  const input = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => { input.props.onChangeText('đang gõ dở'); });
  await wait(700);
  expect(fetchMock).not.toHaveBeenCalled();
  await press('chat-add-note');
  await wait(700);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
