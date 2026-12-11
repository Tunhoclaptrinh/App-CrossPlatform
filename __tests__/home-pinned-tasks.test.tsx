import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppNavigator } from '@/navigation/AppNavigator';
import type { RootStackParamList } from '@/navigation/types';
import { useAppStore } from '@/hooks/useAppStore';
import { TaskChip } from '@/screens/EveSenseHome/components/TaskChip';
import { StoryBubble } from '@/screens/EveSenseHome/components/StoryBubble';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import i18n from '@/i18n';
import type { QuickTask } from '@/types/evesense';

const navigation = createNavigationContainerRef<RootStackParamList>();
const expense: QuickTask = {
  id: 'qa-expense', templateId: 'expense', templateVersion: 1, name: 'Hóa đơn / chi tiêu',
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false,
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
};
const pinned: QuickTask = { ...expense, id: 'qa-pinned', templateId: 'debt_note', name: 'Sổ ghi nợ và cho vay của gia đình với tên rất dài để kiểm tra dấu ba chấm' };
const unpinned: QuickTask = { ...expense, id: 'qa-unpinned', templateId: 'inventory', name: 'Kho riêng', pinned: false };
let view: TestRenderer.ReactTestRenderer;
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
async function press(id: string) {
  const target = nodes(id).find(node => typeof node.props.onPress === 'function')!;
  expect(target).toBeDefined();
  await act(async () => target.props.onPress());
}
async function render(tasks: QuickTask[], showProfiles = true) {
  await act(async () => {
    await useAppStore.persist.rehydrate();
    useAppStore.setState({
      quickTasks: tasks, connections: [], evidenceArchiveEntries: [], introSeen: true, storeHydrationStatus: 'ready',
      themeMode: 'light', themeStyle: 'default', reduceMotion: true, routingMode: 'edge_local',
      homeAppearance: { ...useAppStore.getState().homeAppearance, showProfiles, showTasks: true, tips: false },
    });
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
        <NavigationContainer ref={navigation}><AppNavigator /></NavigationContainer>
      </SafeAreaProvider>,
    );
  });
}
beforeEach(async () => {
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network disabled for UI tests'));
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

test('the secondary rail contains only pinned tasks and excludes default shortcuts already in the circular row', async () => {
  await render([expense, pinned, unpinned]);
  expect(view.root.findAllByType(TaskChip).filter(node => !node.props.circular).map(node => node.props.title)).toEqual([pinned.name]);
  expect(view.root.findAllByType(TaskChip).find(node => node.props.circular)?.props.title).toBe(expense.name);
  expect(view.root.findAllByType(StoryBubble).some(node => node.props.label === expense.name)).toBe(true);
  expect(nodes('pinned-tasks').length).toBeGreaterThan(0);
  expect(JSON.stringify(view.toJSON())).toContain('ĐÃ GHIM');
  expect(nodes('edit-task-qa-pinned').length).toBeGreaterThan(0);
  expect(nodes('open-activity').length).toBeGreaterThan(0);
  expect(nodes('home-add-task').length).toBeGreaterThan(0);
});

test('a standard task moved to the main circular row keeps its saved-task run and edit controls', async () => {
  await render([expense]);
  expect(nodes('pinned-tasks')).toHaveLength(0);
  expect(nodes('edit-task-qa-expense').length).toBeGreaterThan(0);
  await press('run-task-qa-expense');
  expect(view.root.findByType(MultimodalDialogueSheet).props.selectedTask?.id).toBe(expense.id);
});

test.each([{ tasks: [] }, { tasks: [unpinned] }])('no pinned tasks leave no empty secondary rail and keep the main shortcuts and Recent row', async ({ tasks }) => {
  await render(tasks);
  expect(nodes('pinned-tasks')).toHaveLength(0);
  expect(view.root.findAllByType(TaskChip)).toHaveLength(0);
  expect(nodes('open-template-library').length).toBeGreaterThan(0);
  expect(nodes('open-activity').length).toBeGreaterThan(0);
});

test('long pinned names use a single line with an ellipsis and keep their full accessible name and edit action', async () => {
  await render([pinned]);
  const chip = view.root.findByType(TaskChip);
  const label = chip.findAll(node => node.props.children === pinned.name && node.props.numberOfLines === 1)[0];
  expect(label.props.numberOfLines).toBe(1);
  expect(label.props.ellipsizeMode).toBe('tail');
  expect(chip.props.accessibilityLabel).toContain(pinned.name);
  await press('edit-task-qa-pinned');
  expect(navigation.getCurrentRoute()?.name).toBe('QuickTaskEditor');
  expect(useAppStore.getState().quickTasks[0].name).toBe(pinned.name);
});

test('Add remains reachable when profiles and the empty pinned rail are hidden', async () => {
  await render([unpinned], false);
  expect(nodes('pinned-tasks')).toHaveLength(0);
  await press('home-add-task');
  expect(navigation.getCurrentRoute()?.name).toBe('TemplateLibrary');
});

test('a pinned standard task is retained if its matching circular profile row is hidden', async () => {
  await render([expense], false);
  expect(view.root.findAllByType(TaskChip).map(node => node.props.title)).toEqual([expense.name]);
  await press('run-task-qa-expense');
  expect(nodes('detected-intent').some(node => node.props.children === expense.name)).toBe(true);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
