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
let view: TestRenderer.ReactTestRenderer | undefined;

async function render() {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <QuickTaskEditorScreen
          navigation={{ goBack: jest.fn(), navigate: jest.fn(), dispatch: jest.fn(), popTo: jest.fn(), addListener: jest.fn(() => jest.fn()) } as never}
          route={{ params: { templateId: 'expense' } } as never}
        />
      </SafeAreaProvider>,
    );
  });
  return view!;
}
const row = () => view!.root.findAll(node => node.props.testID === 'task-feedback-switch')[0];

beforeEach(async () => {
  useAppStore.setState({ quickTasks: [], connections: [], storeHydrationStatus: 'ready' });
  await i18n.changeLanguage('vi');
});
afterEach(async () => {
  if (view) await act(async () => view!.unmount());
  view = undefined;
});

test('the reply switch says what it does and starts on', async () => {
  await render();
  expect(row().props).toMatchObject({
    title: i18n.t('evesense.feedback.taskLabel'),
    subtitle: i18n.t('evesense.feedback.taskHint'),
    value: true,
  });
  expect(i18n.t('evesense.feedback.taskHint')).toContain('chỉ hiện trạng thái gửi');
  await act(async () => { row().props.onValueChange(false); });
  expect(row().props.value).toBe(false);
});
