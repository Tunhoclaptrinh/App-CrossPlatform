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
import { clearRouterKey, REWRITE_SYSTEM_PROMPT, saveRouterKey } from '@/services/ai/cloudRouter';
import { parseWorkflowFields } from '@/services/evesense/workflowFields';
import { parseHuman, REWRITE_PROMPT, ROUTER_PROMPT } from '@/services/ai/cloudRouter';
/** The filled human message back to its values (router or rewrite template). */
const readUser = (content: string): any => parseHuman(ROUTER_PROMPT, content) ?? parseHuman(REWRITE_PROMPT, content);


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
const sentBody = (index: number) => readUser(JSON.parse(fetchMock.mock.calls[index][1].body).messages[1].content);
/** Rewrite calls (they run once the chat has earlier messages): answered with the message as it was. */
const rewriteMock = jest.fn();
const rewriteBody = (index: number) => readUser(JSON.parse(rewriteMock.mock.calls[index][1].body).messages[1].content);
const openAi = async (url: string, init: { body: string }) => {
  const body = JSON.parse(init.body);
  if (body.messages[0].content !== REWRITE_SYSTEM_PROMPT) return fetchMock(url, init);
  rewriteMock(url, init);
  const message = readUser(body.messages[1].content).message;
  return {
    ok: true, status: 200,
    json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ standalone_text: message, changed: false }) } }] }),
  };
};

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
function Harness({ mode, start = blank, homeResets, ...rest }: { mode: RoutingMode; start?: QuickTask; homeResets?: boolean } & Partial<MultimodalDialogueSheetProps>) {
  const [selected, setSelected] = useState<QuickTask | null>(start);
  const [feedback, setFeedback] = useState<MultimodalDialogueSheetProps['transmissionFeedback'] | undefined>(undefined);
  // Like Home: a new capture after a router pick goes back to "Auto" with a fresh id and an idle status.
  const homeReset = homeResets
    ? {
      onNewCapture: (reroute?: boolean) => {
        setFeedback({ type: 'idle', message: '' });
        if (reroute) setSelected({ ...blank, id: `auto-${Math.random()}` });
      },
    }
    : {};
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
        onDraftChange={draftChange} onConfirmDispatch={dispatch} autoSendDelayMs={0}
        onPickTask={task => {
          pick(task);
          setSelected(current => current && { ...task, id: current.id });
          setDestinationId(destinationForPickedTask(mode, task));
        }}
        {...rest}
        {...homeReset}
        {...(feedback ? { transmissionFeedback: feedback } : {})}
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
  rewriteMock.mockReset();
  jest.spyOn(globalThis, 'fetch').mockImplementation(openAi as unknown as typeof fetch);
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
  // In the chat a clear route is sent at once, with the values the router read.
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(dispatch.mock.calls[0][0].fields?.workflow?.find(field => field.key === 'total')?.value).toBe('45000');
});

test('a task the user opened is never replaced and is sent as selected', async () => {
  respond({ action: 'route', task_id: 'task-cal', confidence: 0.99 });
  await mount('cloud_ai', { start: expense });
  await commit('mai 9h gặp anh Nam');
  expect(sentBody(0).selected_task_id).toBe('task-exp');
  expect(pick).not.toHaveBeenCalled();
  expect(shows('cloud-router-picked')).toBe(false);
});

test('a question is answered with a tap, recorded in the conversation, and the router reads again; the draft waits for the answer', async () => {
  respond(
    { action: 'ask', task_id: null, confidence: 0.5, question: 'Bạn muốn lưu thành lịch hẹn hay khoản chi?', options: ['Lịch hẹn', 'Chi tiêu nhà'] },
    { action: 'route', task_id: 'task-cal', confidence: 1 },
  );
  await mount('hybrid_auto');
  await commit('mai 9h gặp anh Nam ở Highlands, nhớ trả 200k');
  expect(text()).toContain('Lưu ghi chú này vào Lịch hẹn hay Chi tiêu nhà?');
  // Two tasks and "skip".
  expect(shows('cloud-router-option-2')).toBe(true);
  expect(shows('cloud-router-option-3')).toBe(false);
  // A plain chat: no draft card or Send while the question is open.
  expect(shows('chat-send-row')).toBe(false);
  await press('cloud-router-option-0');
  expect(pick).toHaveBeenCalledWith(calendar);
  expect(shows('local-answer')).toBe(true);
  await wait(700);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(sentBody(1).conversation).toEqual([
    { role: 'assistant', text: 'Lưu ghi chú này vào Lịch hẹn hay Chi tiêu nhà?' },
    { role: 'user', text: 'Lịch hẹn' },
  ]);
  expect(sentBody(1).selected_task_id).toBe('task-cal');
  // Once the answer settles the task, the message goes out without a Send tap.
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('in the chat there is no draft form: one line with the destination and a small Send', async () => {
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95, fields: [{ key: 'amount', value: '35000', evidence: '35k' }] });
  await mount();
  await commit('an trua 35k');
  expect(shows('chat-send-row')).toBe(true);
  expect(shows('draft-card')).toBe(false);
  expect(shows('draft-field-vendor')).toBe(false);
  expect(shows('draft-field-category')).toBe(false);
  expect(nodes('confirm-capture')[0].props.disabled).toBe(false);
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
  expect(dispatch).not.toHaveBeenCalled();
  await press('cloud-router-option-2');
  expect(latest().fields?.amount).toBe('155000');
  await wait(700);
  expect(sentBody(1).conversation.at(-1)).toEqual({ role: 'user', text: '155000' });
  // The second question offers only "skip".
  await press('cloud-router-option-0');
  respond({ action: 'route', task_id: 'task-exp', confidence: 1 });
  await wait(700);
  expect(sentBody(2).conversation.at(-1)).toEqual({ role: 'user', text: 'skipped' });
  // Nothing goes out while a question is open; the final route sends once, with the tapped total.
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(dispatch.mock.calls[0][0].fields?.amount).toBe('155000');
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

test('after a send, the next message is routed again when the router had picked the task', async () => {
  const newCapture = jest.fn();
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { onNewCapture: newCapture });
  await commit('an lau 800k');
  expect(pick).toHaveBeenCalledWith(expense);
  await act(async () => view.update(
    <Harness mode="cloud_ai" onNewCapture={newCapture} transmissionFeedback={{ type: 'success', message: 'Đã ghi', processingState: 'completed' }} />,
  ));
  const input = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => { input.props.onChangeText('mai 9h hop'); });
  expect(newCapture).toHaveBeenCalledWith(true);
});

test('after a send, a task the user opened stays for the next message', async () => {
  const newCapture = jest.fn();
  await mount('cloud_ai', { start: expense, onNewCapture: newCapture });
  await act(async () => view.update(
    <Harness mode="cloud_ai" start={expense} onNewCapture={newCapture} transmissionFeedback={{ type: 'success', message: 'Đã ghi', processingState: 'completed' }} />,
  ));
  const input = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => { input.props.onChangeText('them 20k nua'); });
  expect(newCapture).toHaveBeenCalledWith(false);
});

test('when the workflow asks back, the typed answer goes to it: the router stays quiet and its required fields do not block', async () => {
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount();
  await commit('an lau 200k chia tien nhom');
  expect(dispatch).toHaveBeenCalledTimes(1);
  const asked = {
    type: 'error' as const, message: 'Cần bổ sung', reply: 'Ai trả và chia mấy người?', processingState: 'review_required' as const, suggestions: [],
    fields: parseWorkflowFields({ fieldSchema: [{ key: 'payer', label: 'Người trả', type: 'text', required: true }] }),
  };
  await act(async () => { view.update(<Harness mode="cloud_ai" transmissionFeedback={asked} />); });
  // The reply is checked twice at once (with the question as context, and alone); it fits the same task, so it is the answer.
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.9 }, { action: 'route', task_id: 'task-exp', confidence: 0.9 });
  await commit('toi tra, chia 4');
  expect(fetchMock).toHaveBeenCalledTimes(3);
  const checks = [sentBody(1), sentBody(2)];
  // With the question as context the current task is named; alone, no task is named so the pick is unbiased.
  expect(checks.find(body => body.conversation.length)?.selected_task_id).toBe('task-exp');
  expect(checks.find(body => !body.conversation.length)?.selected_task_id).toBeNull();
  expect(checks.find(body => body.conversation.length)?.conversation).toEqual([{ role: 'user', text: 'an lau 200k chia tien nhom' }, { role: 'assistant', text: 'Ai trả và chia mấy người?' }]);
  expect(checks.some(body => !body.conversation.length)).toBe(true);
  expect(dispatch).toHaveBeenCalledTimes(2);
  expect(dispatch.mock.calls[1][0].note).toBe('an lau 200k chia tien nhom\ntoi tra, chia 4');
});

test('a reply the router cannot place, with another task offered first, is a new note too', async () => {
  const onNewCapture = jest.fn();
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { onNewCapture });
  await commit('an lau 500k');
  const asked = { type: 'error' as const, message: 'Cần bổ sung', reply: 'Ai trả?', processingState: 'review_required' as const, suggestions: [] };
  await act(async () => { view.update(<Harness mode="cloud_ai" onNewCapture={onNewCapture} transmissionFeedback={asked} />); });
  // The router read the capture once; the workflow's question does not make it read again.
  expect(fetchMock).toHaveBeenCalledTimes(1);
  respond({ action: 'ask', task_id: null, confidence: 0.5, question: 'Lịch hẹn hay chi tiêu?', options: ['Lịch hẹn', 'Chi tiêu nhà'] });
  await commit('mai di cho');
  expect(onNewCapture).toHaveBeenCalledWith(true);
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('a reply that belongs to another task starts a new note there instead of answering', async () => {
  const onNewCapture = jest.fn();
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { onNewCapture });
  await commit('an lau 200k chia tien nhom');
  expect(dispatch).toHaveBeenCalledTimes(1);
  const asked = { type: 'error' as const, message: 'Cần bổ sung', reply: 'Ai trả?', processingState: 'review_required' as const, suggestions: [] };
  await act(async () => { view.update(<Harness mode="cloud_ai" onNewCapture={onNewCapture} transmissionFeedback={asked} />); });
  respond({ action: 'route', task_id: 'task-cal', confidence: 0.95 });
  await commit('mai 9h hop voi sep');
  // Not sent as the answer; a new capture is started and routed again.
  expect(onNewCapture).toHaveBeenCalledWith(true);
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('a reply that clearly belongs to another task is checked against the current one and starts a new note', async () => {
  const onNewCapture = jest.fn();
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { onNewCapture });
  await commit('Nay toi di an het 200k');
  const asked = { type: 'error' as const, message: 'Cần bổ sung', reply: 'Ai đã trả và chia mấy người?', processingState: 'review_required' as const, suggestions: [] };
  await act(async () => { view.update(<Harness mode="cloud_ai" onNewCapture={onNewCapture} transmissionFeedback={asked} />); });
  // The model keeps the current task as task_id but offers the other task first, as the prompt asks.
  respond({ action: 'ask', task_id: 'task-exp', confidence: 0.6, question: 'Ghi vào lịch hẹn?', options: ['Lịch hẹn', 'Chi tiêu nhà'] });
  await commit('A mai toi phai di mua choi cho me');
  expect([sentBody(1), sentBody(2)].some(body => body.selected_task_id === 'task-exp')).toBe(true);
  expect(onNewCapture).toHaveBeenCalledWith(true);
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('a reply read amid the conversation as the old task still starts a new note when, read alone, it is another task', async () => {
  const onNewCapture = jest.fn();
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { onNewCapture });
  await commit('Nay toi an lau 600k');
  const asked = { type: 'error' as const, message: 'Cần bổ sung', reply: 'Ai đã trả 600.000đ và chia mấy người?', processingState: 'review_required' as const, suggestions: [] };
  await act(async () => { view.update(<Harness mode="cloud_ai" onNewCapture={onNewCapture} transmissionFeedback={asked} />); });
  fetchMock.mockImplementation(async (_url: string, init: { body: string }) => {
    const sent = readUser(JSON.parse(init.body).messages[1].content);
    // Amid the conversation the model keeps the expense; the reply alone is a calendar item.
    const item = sent.conversation.length ? { action: 'route', task_id: 'task-exp', confidence: 0.9 } : { action: 'route', task_id: 'task-cal', confidence: 0.95 };
    return { ok: true, status: 200, json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(answer(item)) } }] }) };
  });
  await commit('A ti toi phai di mua 10 qua trung');
  expect(onNewCapture).toHaveBeenCalledWith(true);
  expect(dispatch).toHaveBeenCalledTimes(1);
  fetchMock.mockReset();
});

test('an off-topic message while the workflow asks back is not sent as the answer; the AI replies instead', async () => {
  const onNewCapture = jest.fn();
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { onNewCapture });
  await commit('an lau 600k chia tien nhom');
  expect(dispatch).toHaveBeenCalledTimes(1);
  const asked = { type: 'error' as const, message: 'Cần bổ sung', reply: 'Ai trả và chia mấy người?', processingState: 'review_required' as const, suggestions: [] };
  await act(async () => { view.update(<Harness mode="cloud_ai" onNewCapture={onNewCapture} transmissionFeedback={asked} />); });
  respond({ action: 'chat', options: [], reply: 'Mình chỉ giúp ghi chép, không viết code được. Bạn muốn ghi gì?' });
  await commit('Viết cho t thuật toán xâu nhị phân');
  // Make never receives it as an answer, the AI replies, and Make's question stays open.
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(onNewCapture).not.toHaveBeenCalled();
  const all = text();
  expect(all).toContain('không viết code được');
  expect(all.indexOf('Ai trả và chia mấy người?')).toBeLessThan(all.indexOf('Viết cho t thuật toán xâu nhị phân'));
  // The next real answer still goes to Make, with the first note.
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await commit('4 nguoi Tuan tra');
  await wait(50);
  expect(dispatch).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(dispatch.mock.calls[1])).toContain('4 nguoi Tuan tra');
  expect(JSON.stringify(dispatch.mock.calls[1])).not.toContain('thuật toán');
});

test('a clear route waits a moment before it goes out, and Undo keeps the note to send by hand', async () => {
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { autoSendDelayMs: 400 });
  await commit('an trua 35k');
  expect(shows('chat-auto-send')).toBe(true);
  expect(dispatch).not.toHaveBeenCalled();
  await press('chat-undo-send');
  await wait(500);
  expect(dispatch).not.toHaveBeenCalled();
  expect(shows('chat-auto-send')).toBe(false);
  expect(nodes('confirm-capture')[0].props.disabled).toBe(false);
  await press('confirm-capture');
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('without Undo the note goes out once the wait is over', async () => {
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { autoSendDelayMs: 300 });
  await commit('an trua 35k');
  expect(dispatch).not.toHaveBeenCalled();
  await wait(400);
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('the empty chat lists the user flows; tapping one opens it for the next message', async () => {
  await mount();
  expect(text()).toContain(i18n.t('evesense.chat.chatHint'));
  expect(shows('flow-task-exp')).toBe(true);
  expect(shows('flow-task-cal')).toBe(true);
  await press('flow-task-cal');
  expect(pick).toHaveBeenCalledWith(calendar);
  expect(fetchMock).not.toHaveBeenCalled();
});

test('closing the chat after the router picked a task sends Home back to "Auto"', async () => {
  const onNewCapture = jest.fn();
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { onNewCapture, autoSendDelayMs: 5000 });
  await commit('an trua 35k');
  expect(pick).toHaveBeenCalledWith(expense);
  await press('chat-undo-send');
  await press('cancel-capture');
  if (shows('discard-capture-draft')) await press('discard-capture-draft');
  expect(onNewCapture).toHaveBeenCalledWith(true);
});

test('after a greeting, the next message is a capture of its own and the greeting stays above it', async () => {
  respond({ action: 'chat', reply: 'Chào bạn! Bạn muốn ghi gì?', options: ['Chi tiêu nhà'] });
  await mount();
  await commit('alo');
  expect(text()).toContain('Chào bạn! Bạn muốn ghi gì?');
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await commit('an trua 35k');
  await wait(100);
  expect(sentBody(1).capture.text).toBe('an trua 35k');
  expect(text()).toContain('Chào bạn! Bạn muốn ghi gì?');
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(dispatch.mock.calls[0][0].note).toBe('an trua 35k');
});

test('a task chosen from the router question holds for that capture only; the next one is routed again', async () => {
  const newCapture = jest.fn();
  respond({ action: 'ask', question: 'Sổ hay chia tiền?', options: ['Chi tiêu nhà', 'Lịch hẹn'] });
  await mount('cloud_ai', { onNewCapture: newCapture, autoSendDelayMs: 5000 });
  await commit('an lau 500k');
  await press('cloud-router-option-0');
  expect(pick).toHaveBeenCalledWith(expense);
  await act(async () => view.update(
    <Harness mode="cloud_ai" start={expense} onNewCapture={newCapture} transmissionFeedback={{ type: 'success', message: 'Đã ghi', processingState: 'completed' }} />,
  ));
  const input = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => { input.props.onChangeText('mai 9h hop'); });
  expect(newCapture).toHaveBeenCalledWith(true);
});

test('when the AI cannot be reached, the user is told and picks the flow; the note is kept', async () => {
  fetchMock.mockRejectedValue(new TypeError('Network request failed'));
  await mount();
  await commit('cafe 29k');
  await wait(50);
  expect(text()).toContain(i18n.t('evesense.cloudRouter.offlinePick'));
  await press('cloud-router-option-0');
  expect(pick).toHaveBeenCalled();
  expect(text()).toContain('cafe 29k');
});

test('after the router picks a task by itself it does not call again for the same note', async () => {
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { autoSendDelayMs: 5000 });
  await commit('an trua 35k');
  expect(pick).toHaveBeenCalledWith(expense);
  await act(async () => view.update(<Harness mode="cloud_ai" start={expense} autoSendDelayMs={5000} />));
  await wait(50);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('typing right after a send keeps every letter while Home goes back to "Auto"', async () => {
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { homeResets: true });
  await commit('an trua 35k');
  expect(dispatch).toHaveBeenCalledTimes(1);
  await act(async () => view.update(
    <Harness mode="cloud_ai" homeResets transmissionFeedback={{ type: 'success', message: 'Đã ghi', processingState: 'completed' }} />,
  ));
  const typeText = async (value: string) => {
    const input = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
    await act(async () => { input.props.onChangeText(value); });
  };
  const value = () => view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0].props.value;
  await typeText('a');
  expect(value()).toBe('a');
  await typeText('an');
  expect(value()).toBe('an');
});

test('a router question answered by typing stays in the thread, between the note and the answer', async () => {
  respond({ action: 'ask', question: 'Sổ hay lịch?', options: ['Chi tiêu nhà', 'Lịch hẹn'] });
  await mount('cloud_ai', { autoSendDelayMs: 5000 });
  await commit('An lau 600k');
  expect(text()).toContain('Lưu ghi chú này vào Chi tiêu nhà hay Lịch hẹn?');
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await commit('Chi tieu nha nha');
  await wait(50);
  const all = text();
  expect(all).toContain('Lưu ghi chú này vào Chi tiêu nhà hay Lịch hẹn?');
  expect(all.indexOf('An lau 600k')).toBeLessThan(all.indexOf('Lưu ghi chú này vào Chi tiêu nhà hay Lịch hẹn?'));
  expect(all.indexOf('Lưu ghi chú này vào Chi tiêu nhà hay Lịch hẹn?')).toBeLessThan(all.indexOf('Chi tieu nha nha'));
  // The typed answer is shown once, as the note; the question offers no buttons any more.
  expect(all.split('Chi tieu nha nha').length).toBe(all.split('An lau 600k').length);
  expect(shows('cloud-router-option-0')).toBe(false);
  // The router read the question and the typed answer as a conversation.
  expect(JSON.stringify(sentBody(1))).toContain('Lưu ghi chú này vào Chi tiêu nhà hay Lịch hẹn?');
});

test('Enter sends the message, as in a chat', async () => {
  respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
  await mount('cloud_ai', { autoSendDelayMs: 5000 });
  const input = () => view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  expect(input().props.submitBehavior).toBe('submit');
  await act(async () => { input().props.onChangeText('an trua 35k'); });
  await act(async () => { input().props.onSubmitEditing(); });
  await wait(100); // Enter sends on the next frame.
  await wait(800);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(sentBody(0).capture.text).toBe('an trua 35k');
  expect(input().props.value).toBe('');
  // An empty box does nothing.
  await act(async () => { input().props.onSubmitEditing(); });
  await wait(900);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

describe('a message right after a send may correct it', () => {
  const sent = { type: 'success' as const, message: 'Đã ghi', processingState: 'completed' as const, reply: 'Đã ghi 20.000đ chia 5 người, mỗi người 4.000đ.' };
  async function sendFirst() {
    respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
    await mount('cloud_ai', { homeResets: true });
    await commit('di choi het 20k nhom 5 nguoi');
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch.mock.calls[0][0].correction).toBeUndefined();
    await act(async () => view.update(<Harness mode="cloud_ai" homeResets transmissionFeedback={sent} />));
  }

  test('the router is told what was sent; a correction goes back to that task, marked as one', async () => {
    await sendFirst();
    // The model names another task, but a correction always goes where the corrected capture went.
    respond({ action: 'route', task_id: 'task-cal', confidence: 0.9, corrects_previous: true });
    await commit('khong phai, moi nguoi 20k');
    expect(sentBody(1).previous_capture).toEqual({ task_id: 'task-exp', text: 'di choi het 20k nhom 5 nguoi', result: sent.reply });
    // The chat now has earlier messages: the rewrite step read them before the router.
    expect(rewriteMock).toHaveBeenCalledTimes(1);
    expect(rewriteBody(0)).toMatchObject({
      message: 'khong phai, moi nguoi 20k',
      history: [{ role: 'user', text: 'di choi het 20k nhom 5 nguoi' }, { role: 'assistant', text: sent.reply }],
    });
    expect(sentBody(1).capture.rewritten_text).toBeNull();
    expect(pick).toHaveBeenLastCalledWith(expense);
    expect(dispatch).toHaveBeenCalledTimes(2);
    expect(dispatch.mock.calls[1][0]).toMatchObject({ note: 'khong phai, moi nguoi 20k', correction: true });
  });

  test('something new after a send is a capture of its own, not a correction', async () => {
    await sendFirst();
    respond({ action: 'route', task_id: 'task-cal', confidence: 0.95, corrects_previous: false });
    await commit('mai 9h hop');
    expect(pick).toHaveBeenLastCalledWith(calendar);
    expect(dispatch).toHaveBeenCalledTimes(2);
    expect(dispatch.mock.calls[1][0].correction).toBeUndefined();
  });

  test('the correction is announced before it goes out, with Undo', async () => {
    await sendFirst();
    respond({ action: 'route', task_id: 'task-exp', confidence: 1, corrects_previous: true });
    await act(async () => view.update(<Harness mode="cloud_ai" homeResets transmissionFeedback={sent} autoSendDelayMs={60000} />));
    await commit('nham roi, 4 nguoi');
    expect(text()).toContain('Sắp gửi bản sửa của lượt trước đến');
    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  test('after the chat closes, nothing is offered for correction', async () => {
    const close = jest.fn();
    await sendFirst();
    await act(async () => view.update(<Harness mode="cloud_ai" homeResets transmissionFeedback={sent} onClose={close} />));
    await press('cancel-capture');
    respond({ action: 'route', task_id: 'task-exp', confidence: 0.95 });
    await commit('cafe 30k');
    expect(sentBody(1).previous_capture).toBeNull();
  });
});
