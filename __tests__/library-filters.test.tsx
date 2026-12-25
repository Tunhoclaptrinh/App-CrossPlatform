import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import { AppNavigator } from '@/navigation/AppNavigator';
import type { RootStackParamList } from '@/navigation/types';
import { TemplateTile } from '@/screens/TemplateLibrary/components/TemplateTile';
import { templatePresentation } from '@/screens/TemplateLibrary/presentation';

let view: TestRenderer.ReactTestRenderer;
const navigation = createNavigationContainerRef<RootStackParamList>();
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
const press = async (id: string) => { await act(async () => nodes(id).find(node => typeof node.props.onPress === 'function')!.props.onPress()); };
beforeEach(async () => {
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  await useAppStore.persist.rehydrate();
  useAppStore.setState({ introSeen: true, storeHydrationStatus: 'ready', reduceMotion: true, themeMode: 'light', themeStyle: 'default' });
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network disabled'));
  await mount();
});
async function mount() {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
        <NavigationContainer ref={navigation}><AppNavigator /></NavigationContainer>
      </SafeAreaProvider>,
    );
  });
  await press('tab-TemplateLibrary');
}
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

test('only device templates carry a badge while featured, import, icons and two-column tiles remain', async () => {
  const tiles = view.root.findAllByType(TemplateTile);
  expect(tiles).toHaveLength(EVE_SENSE_TEMPLATES.length);
  for (const template of EVE_SENSE_TEMPLATES) {
    const tile = tiles.find(node => node.props.testID === `view-template-${template.id}`)!;
    const labels = tile.findAllByType(Text).map(node => React.Children.toArray(node.props.children).join(''));
    expect(labels).not.toContain(i18n.t('evesense.automationReady'));
    expect(labels.includes(i18n.t('evesense.deviceOnly'))).toBe(template.handler !== 'gateway');
    expect(tile.props.icon).toBeDefined();
    expect(tile.props.color).toBeDefined();
    const container = tile.findAll(node => node.props.containerStyle?.width === '48.3%');
    expect(container.length).toBeGreaterThan(0);
  }
  expect(nodes('featured-template').length).toBeGreaterThan(0);
  expect(nodes('import-workflow-template').length).toBeGreaterThan(0);
  await press('view-template-expense');
  expect(navigation.getCurrentRoute()).toMatchObject({ name: 'TemplateDetails', params: { templateId: 'expense' } });
});

test.each(['all', 'expense', 'inventory', 'calendar', 'work', 'field', 'docs', 'archive'])('the %s underline filter retains its category and resets selection', async category => {
  await press(`library-filter-${category}`);
  const actual = view.root.findAllByType(TemplateTile).map(node => node.props.testID);
  const expected = EVE_SENSE_TEMPLATES.filter(template => category === 'all' || templatePresentation(template.id).category === category).map(template => `view-template-${template.id}`);
  expect(actual).toEqual(expected);
  const selected = nodes(`library-filter-${category}`).find(node => typeof node.props.onPress === 'function')!;
  expect(selected.props.accessibilityState.selected).toBe(true);
  expect(StyleSheet.flatten(selected.props.style)).toMatchObject({ borderBottomWidth: 2 });
  expect(StyleSheet.flatten(selected.props.style).backgroundColor).toBeUndefined();
  expect(view.root.findAllByType(ScrollView).some(node => node.props.horizontal)).toBe(true);
  await press('library-filter-all');
  expect(view.root.findAllByType(TemplateTile)).toHaveLength(EVE_SENSE_TEMPLATES.length);
});

test('with saved tasks the tab opens on the in-use chip, and All shows the library again', async () => {
  expect(nodes('library-filter-mine')).toHaveLength(0);
  const now = new Date().toISOString();
  useAppStore.setState({ quickTasks: [{
    id: 'mine-1', name: 'Chia tien nhom', templateId: 'split_bill', templateVersion: 1, pinned: true,
    reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: now, updatedAt: now,
  }] });
  await act(async () => view.unmount());
  await mount();
  expect(nodes('library-filter-mine').length).toBeGreaterThan(0);
  expect(nodes('in-use-mine-1').length).toBeGreaterThan(0);
  expect(view.root.findAllByType(TemplateTile)).toHaveLength(0);
  expect(nodes('featured-template')).toHaveLength(0);
  await press('library-filter-all');
  expect(nodes('in-use-mine-1')).toHaveLength(0);
  expect(view.root.findAllByType(TemplateTile)).toHaveLength(EVE_SENSE_TEMPLATES.length);
  const used = view.root.findAllByType(TemplateTile).filter(tile => tile.props.usage);
  expect(used.map(tile => tile.props.testID)).toEqual(['view-template-split_bill']);
  expect(used[0].props.usage).toBe(i18n.t('evesense.inUse.title', { count: 1 }));
  await press('view-template-split_bill-usage');
  expect(nodes('in-use-mine-1').length).toBeGreaterThan(0);
  await press('in-use-add');
  expect(view.root.findAllByType(TemplateTile)).toHaveLength(EVE_SENSE_TEMPLATES.length);
});
