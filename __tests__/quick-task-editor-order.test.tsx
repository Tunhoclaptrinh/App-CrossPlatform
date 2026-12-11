import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { QuickTaskEditorScreen } from '@/screens/QuickTaskEditor/QuickTaskEditorScreen';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  usePreventRemove: jest.fn(),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
let view: TestRenderer.ReactTestRenderer;
const flat = () => JSON.stringify(view.toJSON());
const find = (testID: string) =>
  view.root.findAll(node => node.props.testID === testID);

beforeEach(async () => {
  useAppStore.setState({
    quickTasks: [],
    connections: [],
    storeHydrationStatus: 'ready',
  });
  await i18n.changeLanguage('vi');
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <QuickTaskEditorScreen
          navigation={
            {
              goBack: jest.fn(),
              navigate: jest.fn(),
              dispatch: jest.fn(),
              popTo: jest.fn(),
              addListener: jest.fn(() => jest.fn()),
            } as never
          }
          route={{ params: { templateId: 'expense' } } as never}
        />
      </SafeAreaProvider>,
    );
  });
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
});

test('name and webhook come first, the preview strip sits right under them', () => {
  const out = flat();
  const name = out.indexOf('quick-task-name');
  const webhook = out.indexOf('quick-task-webhook');
  const preview = out.indexOf('quick-task-preview');
  const whenRun = out.indexOf('Khi chạy');
  expect(name).toBeGreaterThan(-1);
  expect(name).toBeLessThan(webhook);
  expect(webhook).toBeLessThan(preview);
  expect(preview).toBeLessThan(whenRun);
});

test('the task is still saved with the typed name', async () => {
  const save = find('save-quick-task').find(
    node => typeof node.props.onPress === 'function',
  )!;
  const input = find('quick-task-name').find(
    node => typeof node.props.onChangeText === 'function',
  )!;
  await act(async () => input.props.onChangeText('Chi tiêu của tôi'));
  await act(async () => {
    await save.props.onPress();
  });
  const tasks = useAppStore.getState().quickTasks;
  expect(tasks).toHaveLength(1);
  expect(tasks[0]).toMatchObject({
    templateId: 'expense',
    name: 'Chi tiêu của tôi',
  });
});
