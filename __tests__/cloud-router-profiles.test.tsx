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
const PROFILE_IDS = ['profile:expense', 'profile:inventory', 'profile:calendar', 'profile:incident'];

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
const text = () => JSON.stringify(view.toJSON());
const wait = (ms: number) => act(async () => { await new Promise<void>(resolve => setTimeout(() => resolve(), ms)); });
const latest = () => draftChange.mock.calls.at(-1)![0];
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

test('with no installed tasks the router is offered the four built-in profiles', async () => {
  respond({ action: 'none' });
  await mount();
  await commit('cafe 45k');
  const body = sentBody(0);
  expect(body.tasks.map((task: { id: string }) => task.id)).toEqual(PROFILE_IDS);
  expect(body.tasks.map((task: { name: string }) => task.name)).toEqual([
    label('evesense.templates.expense.title'),
    label('evesense.templates.inventory.title'),
    label('evesense.templates.calendar.title'),
    label('evesense.router.incident'),
  ]);
  expect(body.tasks.map((task: { kind: string }) => task.kind)).toEqual(['expense', 'inventory', 'calendar', 'incident']);
  const calendarFields = body.tasks[2].fields.map((field: { key: string; required: boolean }) => [field.key, field.required]);
  expect(calendarFields).toEqual([['title', true], ['date', true], ['time', false]]);
  expect(body.tasks[0].fields.some((field: { required: boolean }) => field.required)).toBe(true);
  expect(body.selected_task_id).toBeNull();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).response_format.json_schema.schema.properties.task_id.anyOf[0].enum).toEqual(PROFILE_IDS);
});

test("an installed task of the same family hides that profile; the user's tasks come first", () => {
  const ids = routerTaskList([expense], 'vi', i18n.t, true).map(task => task.id);
  expect(ids).toEqual(['task-exp', 'profile:inventory', 'profile:calendar', 'profile:incident']);
  expect(routerTaskList([expense], 'vi', i18n.t, false).map(task => task.id)).toEqual(['task-exp']);
});

test('a clear capture switches to the profile like a chip tap, shows the picked line and prefills; never sends', async () => {
  respond(
    { action: 'route', task_id: 'profile:expense', confidence: 0.95, fields: [{ key: 'total', value: '45000', evidence: '45k' }] },
    { action: 'route', task_id: 'profile:expense', confidence: 1 },
  );
  await mount();
  await commit('cafe highlands 45k');
  expect(selectIntent).toHaveBeenCalledWith('expense');
  expect(pick).not.toHaveBeenCalled();
  await wait(0);
  expect(shows('cloud-router-picked')).toBe(true);
  expect(text()).toContain(i18n.t('evesense.cloudRouter.picked', { task: label('evesense.templates.expense.title'), destination: 'Chưa chọn được webhook' }));
  expect(latest().fields?.workflow?.find(field => field.key === 'total')?.value).toBe('45000');
  // "Change" lists the profiles; the chosen one first.
  await press('cloud-router-change');
  expect(text()).toContain(label('evesense.templates.inventory.title'));
  // Four profiles and "skip".
  expect(shows('cloud-router-option-4')).toBe(true);
  expect(dispatch).not.toHaveBeenCalled();
});

test('a profile the user chose is sent as selected and never replaced', async () => {
  respond({ action: 'route', task_id: 'profile:expense', confidence: 0.99 });
  await mount({ intent: 'calendar' });
  await commit('mai 9h gặp anh Nam');
  expect(sentBody(0).selected_task_id).toBe('profile:calendar');
  expect(selectIntent).not.toHaveBeenCalled();
  expect(pick).not.toHaveBeenCalled();
  expect(shows('cloud-router-picked')).toBe(false);
});

test('a keyword guess (Hybrid, chip on auto) does not bind the router; it may still pick', async () => {
  respond({ action: 'route', task_id: 'profile:expense', confidence: 0.95 });
  await mount({ mode: 'hybrid_auto', intent: 'calendar', chosenIntent: 'auto' });
  await commit('ăn trưa hết 25k');
  expect(sentBody(0).selected_task_id).toBeNull();
  expect(selectIntent).toHaveBeenCalledWith('expense');
  expect(dispatch).not.toHaveBeenCalled();
});

test('a likely profile below the auto-pick bar asks to confirm with one tap', async () => {
  respond({ action: 'route', task_id: 'profile:calendar', confidence: 0.7 });
  await mount();
  await commit('gặp anh Nam');
  expect(selectIntent).not.toHaveBeenCalled();
  expect(text()).toContain(i18n.t('evesense.cloudRouter.confirmTask', { task: label('evesense.templates.calendar.title') }));
  await press('cloud-router-option-0');
  expect(selectIntent).toHaveBeenCalledWith('calendar');
});

test('a greeting with no tasks shows profile chips; a chip clears the greeting and starts that profile', async () => {
  respond({
    action: 'chat',
    reply: 'Chào bạn! Bạn có thể ghi một khoản chi hoặc một lịch hẹn.',
    options: [label('evesense.templates.expense.title'), label('evesense.templates.calendar.title')],
  });
  await mount();
  await commit('chào em');
  expect(shows('cloud-router-reply')).toBe(true);
  expect(shows('cloud-router-start-1')).toBe(true);
  expect(text()).toContain(label('evesense.templates.calendar.title'));
  await press('cloud-router-start-1');
  expect(selectIntent).toHaveBeenCalledWith('calendar');
  expect(pick).not.toHaveBeenCalled();
  expect(latest().note).toBe('');
  expect(shows('cloud-router-reply')).toBe(false);
  expect(dispatch).not.toHaveBeenCalled();
});

test('a question with profile options picks the profile and is recorded in the conversation', async () => {
  respond(
    {
      action: 'ask', confidence: 0.5, question: 'Bạn muốn lưu thành lịch hẹn hay khoản chi?',
      options: [label('evesense.templates.calendar.title'), 'profile:expense'],
    },
    { action: 'none' },
  );
  await mount({ mode: 'hybrid_auto' });
  await commit('mai 9h gặp anh Nam, nhớ trả 200k');
  // The question names the two offered flows, whatever the model wrote.
  expect(text()).toContain('Lưu ghi chú này vào Thêm lịch hẹn hay Hóa đơn / chi tiêu?');
  expect(shows('cloud-router-option-2')).toBe(true);
  expect(shows('cloud-router-option-3')).toBe(false);
  await press('cloud-router-option-0');
  expect(selectIntent).toHaveBeenCalledWith('calendar');
  await wait(700);
  expect(sentBody(1).conversation.at(-1)).toEqual({ role: 'user', text: label('evesense.templates.calendar.title') });
  expect(sentBody(1).selected_task_id).toBe('profile:calendar');
  expect(dispatch).not.toHaveBeenCalled();
});

test('validation accepts profile ids only when they were offered', () => {
  const tasks = routerTaskList([], 'vi', i18n.t, true);
  const ctx = { tasks, sources: ['cafe 45k'], appLanguage: 'vi' as const };
  expect(validateRouterResponse(answer({ action: 'route', task_id: 'profile:expense', confidence: 0.9 }), ctx)?.taskId).toBe('profile:expense');
  const withExpense = routerTaskList([expense], 'vi', i18n.t, true);
  const hidden = validateRouterResponse(answer({ action: 'route', task_id: 'profile:expense', confidence: 0.9 }), { ...ctx, tasks: withExpense });
  expect(hidden?.taskId).toBeNull();
  expect(hidden?.action).toBe('ask');
  const chat = validateRouterResponse(answer({ action: 'chat', reply: 'Chào bạn!', options: ['Ghi nhớ đồ', 'profile:nope'] }), ctx);
  expect(chat?.options).toEqual([{ kind: 'task', taskId: 'profile:inventory', label: label('evesense.templates.inventory.title') }]);
});

test('the prompt explains profile ids and the off-topic reply, at the current version', () => {
  expect(ROUTER_PROMPT_VERSION).toBe('2026-12-25.2');
  expect(ROUTER_SYSTEM_PROMPT).toContain('"profile:"');
  expect(ROUTER_SYSTEM_PROMPT).toContain('only help capture');
  expect(ROUTER_SYSTEM_PROMPT).toContain('cannot answer that kind of request');
  const { body } = buildRouterRequest({ tasks: routerTaskList([], 'vi', i18n.t, true), text: 'x', appLanguage: 'vi' });
  expect(body.messages[0].content).toBe(ROUTER_SYSTEM_PROMPT);
});
