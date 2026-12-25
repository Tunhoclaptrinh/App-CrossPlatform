import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { QuickTaskEditorScreen } from '@/screens/QuickTaskEditor/QuickTaskEditorScreen';
import { routerTaskList } from '@/services/ai/cloudRouter';
import { createConfigurationBackup, parseConfigurationBackup } from '@/services/evesense/configurationBackup';
import { buildRouterRequest, ROUTER_PROMPT_VERSION, ROUTER_SYSTEM_PROMPT } from '@/services/ai/cloudRouter';
import { quickTaskSchema, quickTaskSettingsSchema } from '@/utils/evesense';
import type { QuickTask } from '@/types/evesense';
import { parseHuman, REWRITE_PROMPT, ROUTER_PROMPT } from '@/services/ai/cloudRouter';
/** The filled human message back to its values (router or rewrite template). */
const readUser = (content: string): any => parseHuman(ROUTER_PROMPT, content) ?? parseHuman(REWRITE_PROMPT, content);


jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  usePreventRemove: jest.fn(),
}));

const settings = { name: 'Chi tiêu', pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true };
const task = (changes: Partial<QuickTask> = {}): QuickTask => ({
  id: 'task-exp', templateId: 'expense', templateVersion: 1, ...settings,
  createdAt: '2026-12-11T00:00:00.000Z', updatedAt: '2026-12-11T00:00:00.000Z', ...changes,
});
const t = i18n.t.bind(i18n);
const sentTasks = (tasks: QuickTask[], withProfiles = false) => {
  const { body } = buildRouterRequest({ tasks: routerTaskList(tasks, 'vi', t, withProfiles), text: 'ăn trưa 25k', appLanguage: 'vi' });
  return readUser(body.messages[1].content).tasks as { id: string; kind: string; description: string }[];
};

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, left: 0, right: 0, bottom: 0 } };
let view: TestRenderer.ReactTestRenderer | undefined;
async function render(params: { templateId: string; taskId?: string }) {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <QuickTaskEditorScreen
          navigation={{ goBack: jest.fn(), navigate: jest.fn(), dispatch: jest.fn(), popTo: jest.fn(), addListener: jest.fn(() => jest.fn()) } as never}
          route={{ params } as never}
        />
      </SafeAreaProvider>,
    );
  });
}
const field = () => view!.root.findAll(node => node.props.testID === 'task-description' && typeof node.props.onChangeText === 'function')[0];
const save = async () => {
  const button = view!.root.findAll(node => node.props.testID === 'save-quick-task' && typeof node.props.onPress === 'function')[0];
  await act(async () => { await button.props.onPress(); });
};

beforeEach(async () => {
  useAppStore.setState({ quickTasks: [], connections: [], storeHydrationStatus: 'ready' });
  await i18n.changeLanguage('vi');
});
afterEach(async () => {
  if (view) await act(async () => view!.unmount());
  view = undefined;
});

describe('schema', () => {
  test('accepts a trimmed description up to 200 characters and rejects longer ones', () => {
    expect(quickTaskSettingsSchema.parse({ ...settings, description: '  đi ăn chung  ' }).description).toBe('đi ăn chung');
    expect(quickTaskSettingsSchema.safeParse({ ...settings, description: 'a'.repeat(200) }).success).toBe(true);
    expect(quickTaskSettingsSchema.safeParse({ ...settings, description: 'a'.repeat(201) }).success).toBe(false);
  });

  test('tasks stored before the field existed still load', () => {
    const old = task();
    expect('description' in old).toBe(false);
    expect(quickTaskSchema.parse(old).description).toBeUndefined();
  });
});

describe('editor', () => {
  test('a task created from a template starts with the template summary, editable, and saves it', async () => {
    await render({ templateId: 'expense' });
    expect(field().props.value).toBe(t('evesense.templates.expense.summary'));
    expect(field().props.maxLength).toBe(200);
    expect(field().props.multiline).toBe(true);
    expect(JSON.stringify(view!.toJSON())).toContain(t('evesense.editor.descriptionHint'));
    await act(async () => { field().props.onChangeText('đi ăn chung, chia tiền với bạn bè'); });
    await save();
    expect(useAppStore.getState().quickTasks[0].description).toBe('đi ăn chung, chia tiền với bạn bè');
  });

  test('editing a task shows and updates its description', async () => {
    useAppStore.setState({ quickTasks: [task({ description: 'ăn trưa với đồng nghiệp' })] });
    await render({ templateId: 'expense', taskId: 'task-exp' });
    expect(field().props.value).toBe('ăn trưa với đồng nghiệp');
    await act(async () => { field().props.onChangeText('cà phê sáng'); });
    await save();
    expect(useAppStore.getState().quickTasks[0].description).toBe('cà phê sáng');
  });

  test('an old task without a description opens with an empty field', async () => {
    useAppStore.setState({ quickTasks: [task()] });
    await render({ templateId: 'expense', taskId: 'task-exp' });
    expect(field().props.value).toBe('');
  });
});

test('configuration backup keeps the description', async () => {
  await useAppStore.getState().saveQuickTask({ templateId: 'expense', settings: { ...settings, description: 'chia tiền nhóm' } });
  const restored = parseConfigurationBackup(createConfigurationBackup({ ...useAppStore.getState() }));
  expect(restored.configuration.quickTasks[0].description).toBe('chia tiền nhóm');
});

describe('router request', () => {
  test('uses the prompt version that reads descriptions', () => {
    expect(ROUTER_PROMPT_VERSION).toBe('2026-12-25.2');
    expect(ROUTER_SYSTEM_PROMPT).toContain('description');
  });

  test('sends the task\'s own text, else the template summary', () => {
    const [own, fallback] = sentTasks([
      task({ description: 'ăn trưa với đồng nghiệp' }),
      task({ id: 'task-cal', templateId: 'calendar', name: 'Lịch', includeNote: true }),
    ]);
    expect(own.description).toBe('ăn trưa với đồng nghiệp');
    expect(fallback.description).toBe(t('evesense.templates.calendar.summary'));
  });

  test('built-in profiles carry their chip hint', () => {
    const sent = sentTasks([], true);
    expect(sent.find(item => item.id === 'profile:expense')?.description).toBe(t('evesense.router.expenseDescription'));
    expect(sent.find(item => item.id === 'profile:incident')?.description).toBe(t('evesense.router.incidentDescription'));
  });

  test('masks long digit runs and caps at 200 characters', () => {
    const [masked] = sentTasks([task({ description: 'thẻ 4111 1111 1111 1234 công ty' })]);
    expect(masked.description).not.toContain('4111');
    expect(masked.description).toContain('••••234');
    const [long] = sentTasks([task({ description: 'x'.repeat(260) })]);
    expect(long.description).toHaveLength(200);
  });

  test('two expense tasks go out with both descriptions', () => {
    const sent = sentTasks([
      task({ id: 't_exp', name: 'Sổ chi tiêu', description: 'chi tiêu cá nhân hằng ngày' }),
      task({ id: 't_split', name: 'Chia tiền nhóm', description: 'đi ăn chung, chia tiền với bạn bè' }),
    ]);
    expect(sent.map(item => [item.id, item.kind, item.description])).toEqual([
      ['t_exp', 'expense', 'chi tiêu cá nhân hằng ngày'],
      ['t_split', 'expense', 'đi ăn chung, chia tiền với bạn bè'],
    ]);
  });
});
