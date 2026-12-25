import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '@/components/common/AppToast';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { InUseTasks } from '@/screens/TemplateLibrary/components/InUseTasks';
import { ConnectionManager } from '@/screens/EveSenseSettings/components/ConnectionManager';
import { taskDestination, taskUsages, tasksUsing } from '@/services/evesense/taskUsage';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (effect: () => void | (() => void)) => require('react').useEffect(effect, [effect]),
}));
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  offlineQueue: { getQueue: jest.fn(async () => []) },
  onOutboxChanged: jest.fn(() => () => undefined),
}));
jest.mock('@/services/evesense/dispatchHistory', () => ({ dispatchHistory: { read: jest.fn(async () => []) } }));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const NOW = new Date().toISOString();
const conn = (id: string, extra: Partial<AutomationConnection> = {}): AutomationConnection => ({
  id,
  name: `Hook ${id}`,
  provider: 'make',
  webhookUrl: `https://hook.eu1.make.com/${id}-secret-path`,
  createdAt: NOW,
  updatedAt: NOW,
  ...extra,
});
const task = (id: string, extra: Partial<QuickTask> = {}): QuickTask => ({
  id,
  name: `Task ${id}`,
  templateId: 'split_bill',
  templateVersion: 1,
  pinned: true,
  reviewBeforeRun: true,
  includeNote: true,
  feedbackEnabled: true,
  createdAt: NOW,
  updatedAt: NOW,
  ...extra,
});

const ok = conn('ok', { lastTestedAt: NOW, lastTestStatus: 'success' });
const broken = conn('broken', { lastTestedAt: NOW, lastTestStatus: 'failed' });
const spare = conn('spare');
const split = task('split', { connectionId: 'ok', description: 'di an chung, chia tien' });
const todo = task('todo', { templateId: 'todo_list', connectionId: 'broken' });
const loose = task('loose');

describe('taskUsage', () => {
  it('lists the tasks bound to a connection', () => {
    expect(tasksUsing('ok', [split, todo, loose])).toEqual([split]);
    expect(tasksUsing('spare', [split, todo, loose])).toEqual([]);
  });

  it('has no destination without a usable webhook', () => {
    expect(taskDestination(split, [ok])).toBe(ok);
    expect(taskDestination(loose, [ok])).toBeUndefined();
    expect(taskDestination(task('gone', { connectionId: 'removed' }), [ok])).toBeUndefined();
    expect(taskDestination(task('phone', { connectionId: 'p' }), [conn('p', { provider: 'device' })])).toBeUndefined();
    expect(taskDestination(task('blank', { connectionId: 'b' }), [conn('b', { webhookUrl: ' ' })])).toBeUndefined();
  });

  it('reports each task with its destination health', () => {
    const usages = taskUsages({ tasks: [split, todo, loose], connections: [ok, broken], queue: [], history: [] });
    expect(usages.map(item => [item.task.id, item.state, item.connection?.id])).toEqual([
      ['split', 'ok', 'ok'],
      ['todo', 'error', 'broken'],
      ['loose', 'missing', undefined],
    ]);
  });
});

let view: TestRenderer.ReactTestRenderer;
const testConnection = jest.fn(async () => ({ success: true, message: 'pong' }));
const settle = () => act(async () => {
  await new Promise<void>(resolve => setTimeout(() => resolve(), 0));
});
async function render(element: React.ReactElement, tasks: QuickTask[], connections: AutomationConnection[]) {
  useAppStore.setState({ connections, quickTasks: tasks, reduceMotion: true, testConnection } as never);
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ToastProvider>{element}</ToastProvider>
      </SafeAreaProvider>,
    );
  });
  await settle();
}
afterEach(() => {
  act(() => view?.unmount());
  jest.clearAllMocks();
});
const byId = (testID: string) => view.root.findAll(node => node.props.testID === testID)[0];
const strings = (node: TestRenderer.ReactTestInstance): string[] =>
  node.children.flatMap(child => (typeof child === 'string' ? [child] : strings(child)));
const textOf = (testID: string) => (byId(testID) ? strings(byId(testID)).join(' ') : '');
const text = () => JSON.stringify(view.toJSON());

describe('InUseTasks', () => {
  it('shows nothing when no task is saved', async () => {
    await render(<InUseTasks onEdit={jest.fn()} />, [], [ok]);
    expect(byId('in-use-tasks')).toBeUndefined();
  });

  it('shows every saved task with its template, description, destination and state', async () => {
    await render(<InUseTasks onEdit={jest.fn()} />, [split, todo, loose], [ok, broken]);
    expect(text()).toContain(t('evesense.inUse.template', { name: t('evesense.templates.split_bill.title') }));
    expect(textOf('in-use-split')).not.toContain('di an chung, chia tien');
    expect(textOf('in-use-destination-split')).toContain('hook.eu1.make.com');
    expect(text()).not.toContain('secret-path');
    expect(textOf('in-use-state-split')).toContain(t('evesense.connections.health.ok'));
    expect(textOf('in-use-state-todo')).toContain(t('evesense.connections.health.error'));
    expect(textOf('in-use-state-loose')).toContain(t('evesense.inUse.missing'));
    expect(byId('in-use-destination-loose')).toBeUndefined();
    expect(textOf('in-use-missing-loose')).toContain(t('evesense.inUse.missingHint'));
    expect(byId('in-use-test-loose')).toBeUndefined();
  });

  it('narrows the list with the library search', async () => {
    await render(<InUseTasks onEdit={jest.fn()} query="chia tien" />, [split, todo], [ok, broken]);
    expect(byId('in-use-split')).toBeDefined();
    expect(byId('in-use-todo')).toBeUndefined();
    act(() => view.unmount());
    await render(<InUseTasks onEdit={jest.fn()} query="khong co" />, [split, todo], [ok, broken]);
    expect(text()).toContain(t('evesense.inUse.noMatch'));
  });

  it('ends with an add tile that opens the library, hidden while searching', async () => {
    const onAdd = jest.fn();
    await render(<InUseTasks onEdit={jest.fn()} onAdd={onAdd} />, [split], [ok]);
    await act(async () => byId('in-use-add').props.onPress());
    expect(onAdd).toHaveBeenCalled();
    act(() => view.unmount());
    await render(<InUseTasks onEdit={jest.fn()} onAdd={onAdd} query="chia" />, [split], [ok]);
    expect(byId('in-use-add')).toBeUndefined();
  });

  it('opens the editor and tests the bound connection', async () => {
    const onEdit = jest.fn();
    await render(<InUseTasks onEdit={onEdit} />, [split], [ok]);
    await act(async () => byId('in-use-split').props.onPress());
    expect(onEdit).toHaveBeenCalledWith(split);
    await act(async () => byId('in-use-split').props.onPress());
    await act(async () => {
      await byId('in-use-test-split').props.onPress();
    });
    expect(testConnection).toHaveBeenCalledWith('ok');
  });
});

describe('connection cards', () => {
  it('say which tasks use each connection and flag unused ones', async () => {
    await render(<ConnectionManager />, [split, task('again', { name: 'Again', connectionId: 'ok' })], [ok, spare]);
    expect(textOf('connection-usage-ok')).toBe(`${t('evesense.inUse.usedBy')} Task split Again`);
    expect(textOf('connection-usage-spare')).toContain(t('evesense.inUse.unused'));
  });
});
