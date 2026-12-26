import React, { useState } from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { MultimodalDialogueSheet, type MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { routerTaskList } from '@/services/ai/cloudRouter';
import { captureRoutingMode, destinationForPickedTask, resolveCaptureConnection } from '@/screens/EveSenseHome/captureDestination';
import type { CaptureDraft } from '@/screens/EveSenseHome/types';
import type { AutomationConnection, InferredIntent, QuickTask, RoutingMode } from '@/types/evesense';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import {
  buildRouterRequest,
  clearRouterKey,
  ROUTER_PROMPT_VERSION,
  ROUTER_SYSTEM_PROMPT,
  saveRouterKey,
  validateRouterResponse,
} from '@/services/ai/cloudRouter';
import { parseHuman, REWRITE_PROMPT, ROUTER_PROMPT } from '@/services/ai/cloudRouter';
/** The filled human message back to its values (router or rewrite template). */
const readUser = (content: string): any => parseHuman(ROUTER_PROMPT, content) ?? parseHuman(REWRITE_PROMPT, content);


const n8n: AutomationConnection = {
  id: 'conn-n8n', name: 'n8n nhà', provider: 'n8n', webhookUrl: 'https://automation.example.com/webhook/n8n', createdAt: '', updatedAt: '',
} as AutomationConnection;
const expense: QuickTask = {
  id: 'task-exp', templateId: 'expense', templateVersion: 1, name: 'Chi tiêu nhà', connectionId: n8n.id,
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true,
  createdAt: '2026-12-11T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z',
};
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

let view: TestRenderer.ReactTestRenderer;
const dispatch = jest.fn<Promise<void>, [CaptureDraft]>();
const draftChange = jest.fn<void, [CaptureDraft]>();
const pick = jest.fn();
const selectIntent = jest.fn();
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id && typeof node.props.onPress === 'function');
const press = async (id: string) => { await act(async () => { await nodes(id)[0].props.onPress(); }); };
const shows = (id: string) => view.root.findAll(node => node.props.testID === id).length > 0;
const wait = (ms: number) => act(async () => { await new Promise<void>(resolve => setTimeout(() => resolve(), ms)); });
const label = (key: string) => i18n.t(key);

/** The chat with the Home screen's task, profile and destination rules. */
function Harness({ mode, intent = 'auto', ...rest }: { mode: RoutingMode; intent?: InferredIntent } & Partial<MultimodalDialogueSheetProps>) {
  const [selected, setSelected] = useState<QuickTask | null>(blank);
  const [profile, setProfile] = useState<InferredIntent>(intent);
  const [destinationId, setDestinationId] = useState<string>();
  const chatMode = captureRoutingMode(mode, destinationId);
  const tasks = useAppStore(state => state.quickTasks);
  const bound = resolveCaptureConnection({ mode: chatMode, destinationId, selectedTask: selected, tasks, connections: [n8n] });
  return (
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
      <MultimodalDialogueSheet
        visible onClose={jest.fn()} selectedTask={selected} activeProfileLabel={selected?.name ?? ''} activeProfileColor="#000000"
        boundConnection={bound} destinationLabel={bound?.name ?? 'Chưa chọn được webhook'} routingMode={chatMode} inferredIntent={profile}
        connections={[n8n]} isTransmitting={false} transmissionFeedback={{ type: 'idle', message: '' }}
        onDraftChange={draftChange} onConfirmDispatch={dispatch}
        onSelectIntent={value => {
          selectIntent(value);
          setProfile(value);
        }}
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
async function mount(extra: Partial<React.ComponentProps<typeof Harness>> = {}) {
  await act(async () => { view = TestRenderer.create(<Harness mode="cloud_ai" {...extra} />); });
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
  useAppStore.setState({ quickTasks: [], cloudRouterEnabled: true, routingMode: 'cloud_ai' });
  await saveRouterKey('sk-test-key-abcd');
  fetchMock.mockReset();
  jest.spyOn(globalThis, 'fetch').mockImplementation(fetchMock);
  dispatch.mockReset().mockResolvedValue(undefined);
  draftChange.mockClear();
  pick.mockClear();
  selectIntent.mockClear();
  jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
  jest.spyOn(captureDrafts, 'list').mockResolvedValue([]);
});
afterEach(async () => {
  await act(async () => view?.unmount());
  await clearRouterKey();
  useAppStore.setState({ cloudRouterEnabled: false, routingMode: 'hybrid_auto' });
  jest.restoreAllMocks();
});

test('only installed tasks are offered: none installed means an empty list', async () => {
  respond({ action: 'none' });
  await mount();
  await commit('cafe 45k');
  expect(sentBody(0).tasks).toEqual([]);
  expect(routerTaskList([expense], 'vi', i18n.t).map(task => task.id)).toEqual(['task-exp']);
});

test('a home chip the user tapped does not bind the router and is never replaced', async () => {
  respond({ action: 'route', task_id: 'profile:expense', confidence: 0.99 });
  await mount({ intent: 'calendar' });
  await commit('mai 9h gặp anh Nam');
  expect(sentBody(0).selected_task_id).toBeNull();
  expect(selectIntent).not.toHaveBeenCalled();
  expect(pick).not.toHaveBeenCalled();
  expect(shows('cloud-router-picked')).toBe(false);
});

test('with no fitting task the router asks instead of switching to a built-in profile', async () => {
  useAppStore.setState({ quickTasks: [expense] });
  respond({ action: 'ask', confidence: 0.4, question: 'Bạn muốn lưu ghi chú này vào đâu?' });
  await mount();
  await commit('mua 2 hộp sữa để tủ lạnh');
  expect(sentBody(0).tasks.map((task: { id: string }) => task.id)).toEqual(['task-exp']);
  expect(selectIntent).not.toHaveBeenCalled();
  expect(dispatch).not.toHaveBeenCalled();
});

test('a greeting with no tasks shows no task chips', async () => {
  respond({
    action: 'chat',
    reply: 'Chào bạn! Bạn có thể ghi một khoản chi hoặc một lịch hẹn.',
    options: [label('evesense.templates.expense.title'), 'profile:calendar'],
  });
  await mount();
  await commit('chào em');
  expect(shows('cloud-router-reply')).toBe(true);
  expect(shows('cloud-router-start-0')).toBe(false);
  expect(selectIntent).not.toHaveBeenCalled();
});

test('validation drops profile ids, which are never offered', () => {
  const ctx = { tasks: routerTaskList([expense], 'vi', i18n.t), sources: ['cafe 45k'], appLanguage: 'vi' as const };
  const routed = validateRouterResponse(answer({ action: 'route', task_id: 'profile:expense', confidence: 0.9 }), ctx);
  expect(routed?.taskId).toBeNull();
  expect(routed?.action).toBe('ask');
  const chat = validateRouterResponse(answer({ action: 'chat', reply: 'Chào bạn!', options: ['Ghi nhớ đồ', 'profile:inventory'] }), ctx);
  expect(chat?.options).toEqual([]);
});

test('the prompt keeps the off-topic reply, at the current version', () => {
  expect(ROUTER_PROMPT_VERSION).toBe('2026-12-26.1');
  expect(ROUTER_SYSTEM_PROMPT).toContain('chỉ giúp ghi lại và sắp xếp ghi chú');
  expect(ROUTER_SYSTEM_PROMPT).toContain('không trả lời được loại yêu cầu đó');
  const { body } = buildRouterRequest({ tasks: routerTaskList([], 'vi', i18n.t), text: 'x', appLanguage: 'vi' });
  expect(body.messages[0].content).toBe(ROUTER_SYSTEM_PROMPT);
});
