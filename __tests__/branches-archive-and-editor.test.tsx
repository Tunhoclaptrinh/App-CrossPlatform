import React from 'react';
import { ActivityIndicator, Image, Keyboard, Share, StyleSheet, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { Colors, RadiusPresets } from '@/constants';
import { QUICK_TASK_NAME_MAX_LENGTH } from '@/constants/evesenseTemplates';
import * as captureTools from '@/services/device/captureTools';
import { evidenceArchive } from '@/services/evesense/evidenceArchiveStorage';
import { bundledWorkflowCatalog, fetchWorkflowCatalog } from '@/services/evesense/workflows/catalog';
import { QuickTaskError } from '@/utils/evesense';
import type { AutomationConnection, EvidenceArchiveEntry, QuickTask } from '@/types/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense/offlineQueue';
import { ArchiveContents, type SavedArchive } from '@/screens/EveSenseHome/components/EvidenceArchivePanel/ArchiveContents';
import { EvidenceArchivePanel } from '@/screens/EveSenseHome/components/EvidenceArchivePanel/EvidenceArchivePanel';
import { QuickTaskEditorScreen } from '@/screens/QuickTaskEditor/QuickTaskEditorScreen';
import { WorkflowCatalogPanel } from '@/screens/TemplateLibrary/components/WorkflowCatalogPanel/WorkflowCatalogPanel';
import { FieldPanel } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/FieldPanel';
import { createChatStyles } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/styles';
import { LocalQueuePanel } from '@/screens/Activity/components/LocalQueuePanel';
import { formatVnd } from '@/services/evesense/captureText';
import { PROVIDERS } from '@/screens/EveSenseSettings/components/ConnectionOverview/ProviderMark';

const mockToast = { show: jest.fn() };
jest.mock('@/hooks', () => ({ ...jest.requireActual('@/hooks'), useToast: () => mockToast }));
jest.mock('@/services/evesense/evidenceArchiveStorage', () => ({ evidenceArchive: { read: jest.fn(), remove: jest.fn() } }));
jest.mock('@/services/evesense/workflows/catalog', () => ({
  ...jest.requireActual('@/services/evesense/workflows/catalog'),
  fetchWorkflowCatalog: jest.fn(),
}));
const mockPrevent: { callback?: (event: { data: { action: unknown } }) => void } = {};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  usePreventRemove: (_enabled: boolean, callback: (event: { data: { action: unknown } }) => void) => { mockPrevent.callback = callback; },
}));
const mockResendOne = jest.fn();
const mockRemove = jest.fn();
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  resendQueuedEvent: (...args: unknown[]) => mockResendOne(...args),
  offlineQueue: { ...jest.requireActual('@/services/evesense').offlineQueue, remove: (id: string) => mockRemove(id) },
}));
const mockReminders = { supported: false, list: [] as Array<{ id: string; title: string; body: string; at: number }> };
jest.mock('@/services/device/reminders', () => ({
  remindersSupported: () => mockReminders.supported,
  getReminders: async () => mockReminders.list,
  cancelReminder: async () => undefined,
}));
jest.mock('@/screens/Activity/components/LocalItemDetail', () => ({
  LocalItemDetail: (props: { item: unknown }) => {
    const { View } = require('react-native');
    return props.item ? <View testID="local-item-detail" {...props} /> : null;
  },
}));

type Node = TestRenderer.ReactTestInstance;
const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const NOW = '2026-11-05T02:00:00.000Z';
const defer = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
};
let view: TestRenderer.ReactTestRenderer | undefined;
const all = (predicate: (props: Record<string, unknown>) => boolean) => view!.root.findAll(node => predicate(node.props));
const has = (testID: string) => all(props => props.testID === testID).length > 0;
const byId = (testID: string) => all(props => props.testID === testID && typeof props.onPress === 'function')[0];
const texts = () => view!.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const press = async (node: Node) => { await act(async () => { await node.props.onPress(); }); };
const mount = async (element: React.ReactElement, options?: TestRenderer.TestRendererOptions) => {
  await act(async () => { view = TestRenderer.create(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>, options); });
};

beforeAll(async () => { await i18n.changeLanguage('en'); });
afterAll(async () => { await i18n.changeLanguage('vi'); });
beforeEach(() => {
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', globalContrast: 'normal', reduceMotion: true, connections: [], quickTasks: [] });
});
afterEach(async () => {
  await act(async () => { view?.unmount(); });
  view = undefined;
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

const entry = (suffix = '1', overrides: Partial<EvidenceArchiveEntry> = {}): EvidenceArchiveEntry => ({
  id: `session-${suffix}`, revisionId: `rev-${suffix}`, eventId: `event-${suffix}`, title: `Record ${suffix}`,
  destination: 'local', status: 'local_saved', createdAt: NOW, updatedAt: NOW, bytes: 1024, fileCount: 0, ...overrides,
});
const saved = (item: EvidenceArchiveEntry, extra: Partial<SavedArchive> = {}): SavedArchive => ({
  entry: item, receipt: undefined, files: [], messages: [], manifest: {} as never, ...extra,
});

describe('ArchiveContents branches', () => {
  const onDrive = jest.fn();
  const render = (data: SavedArchive) => mount(<ArchiveContents data={data} busy={false} onShare={jest.fn()} onDrive={onDrive} />);

  test('a missing or short event id is shown whole and a failed copy is reported', async () => {
    jest.spyOn(captureTools, 'copyText').mockRejectedValue(new Error('clipboard'));
    await render(saved(entry('1', { eventId: undefined })));
    expect(texts()).toContain(`${t('evesense.archive.eventId')}: `);
    await press(byId('archive-copy-event-id'));
    expect(captureTools.copyText).toHaveBeenCalledWith('');
    expect(mockToast.show).toHaveBeenCalledWith('error', t('evesense.archive.eventIdCopyFailed'));
    await act(async () => { view!.unmount(); });
    await render(saved(entry('1', { eventId: 'abc' })));
    expect(texts()).toContain(`${t('evesense.archive.eventId')}: abc`);
  });

  test('pending Drive, unknown receipt states and HTTP status are described', async () => {
    await render(saved(entry('1', { status: 'cloud_pending' }), { receipt: { processingState: 'weird', httpStatus: 502 } as never }));
    expect(texts()).toContain(t('evesense.archive.pending'));
    const state = t('evesense.archive.receiptState', { state: t('evesense.delivery.states.unknown') });
    expect(texts()).toContain(`${state} · HTTP 502`);
    await act(async () => { view!.unmount(); });
    await render(saved(entry('2'), { receipt: { processingState: 'accepted' } as never }));
    expect(texts()).toContain(t('evesense.archive.receiptState', { state: t('evesense.delivery.states.accepted') }));
  });

  test('files show a preview, an image that may fail, a saved binary or a cloud-only note, and Drive links open', async () => {
    const files = [
      { sourceId: 'photo', displayName: 'p.jpg', mimeType: 'image/jpeg', bytes: 2048, uri: 'file:///p.jpg' },
      { sourceId: 'notes', displayName: 'notes.txt', mimeType: 'text/plain', bytes: 10, preview: 'hello' },
      { sourceId: 'doc', displayName: 'doc.pdf', mimeType: 'application/pdf', bytes: 10, uri: 'file:///doc.pdf' },
      { sourceId: 'clip', displayName: 'clip.mp4', mimeType: 'video/mp4', bytes: 10 },
    ];
    await render(saved(entry('1', { cloudFileIds: ['drive-a', 'drive-b'] }), { files: files as never }));
    const image = view!.root.findByType(Image);
    expect(image.props.accessibilityLabel).toBe(t('evesense.archive.savedPhoto'));
    expect(texts()).toEqual(expect.arrayContaining([
      t('evesense.archive.textPreview'), 'hello', t('evesense.archive.binarySaved'), t('evesense.archive.cloudOnlyMedia'),
    ]));
    await act(async () => { image.props.onError(); });
    expect(view!.root.findAllByType(Image)).toHaveLength(0);
    expect(texts()).toContain(t('evesense.archive.imageUnavailable'));
    await press(byId('archive-drive-session-1-1'));
    expect(onDrive).toHaveBeenCalledWith('drive-b');
  });
});

describe('EvidenceArchivePanel branches', () => {
  const read = jest.mocked(evidenceArchive.read);
  beforeEach(() => {
    useAppStore.setState({ evidenceArchiveEntries: [entry('1'), entry('2', { createdAt: '2026-11-04T02:00:00.000Z' })] });
    read.mockImplementation(async id => saved(useAppStore.getState().evidenceArchiveEntries.find(item => item.id === id)!) as never);
  });

  test('the search field is revealed above the keyboard', async () => {
    const onRevealSearch = jest.fn();
    const nodeMock = { focus: () => undefined, blur: () => undefined, isFocused: () => false };
    let shown: (() => void) | undefined;
    const remove = jest.fn();
    jest.spyOn(Keyboard, 'addListener').mockImplementation((_event, listener) => { shown = listener as () => void; return { remove } as never; });
    const visible = jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    await mount(<EvidenceArchivePanel onRevealSearch={onRevealSearch} />, { createNodeMock: () => nodeMock });
    await press(byId('archive-toggle-search'));
    const field = all(props => props.testID === 'archive-search-field' && typeof props.onLayout === 'function')[0];
    act(() => { field.props.onLayout(); });
    expect(onRevealSearch).not.toHaveBeenCalled();
    visible.mockReturnValue(true);
    act(() => { field.props.onLayout(); });
    expect(onRevealSearch).toHaveBeenCalledTimes(1);
    expect(onRevealSearch.mock.calls[0][0]).toBeTruthy();
    act(() => { shown!(); });
    expect(onRevealSearch).toHaveBeenCalledTimes(2);
    await press(byId('archive-toggle-search'));
    expect(remove).toHaveBeenCalled();
  });

  test('a second open while a read is running is ignored', async () => {
    const pending = defer<SavedArchive>();
    read.mockReturnValueOnce(pending.promise as never);
    await mount(<EvidenceArchivePanel />);
    act(() => { byId('open-archive-session-1').props.onPress(); });
    act(() => { byId('open-archive-session-2').props.onPress(); });
    expect(read).toHaveBeenCalledTimes(1);
    await act(async () => { pending.resolve(saved(entry('1'))); });
    expect(has('archive-contents-session-1')).toBe(true);
  });

  test('a header query without results offers a reset that clears the header search', async () => {
    const onClearQuery = jest.fn();
    await mount(<EvidenceArchivePanel query="nothing-matches-this" onClearQuery={onClearQuery} />);
    expect(texts()).toContain(t('evesense.archive.noResults'));
    expect(has('archive-toggle-search')).toBe(false);
    await press(byId('archive-reset-search'));
    expect(onClearQuery).toHaveBeenCalledTimes(1);
  });

  test('a failed record is marked in the error colour', async () => {
    useAppStore.setState({ evidenceArchiveEntries: [entry('1'), entry('2', { status: 'error' })] });
    await mount(<EvidenceArchivePanel />);
    const color = (label: string) => StyleSheet.flatten(view!.root.findAllByType(Text).find(node => node.props.children === label)!.props.style).color;
    expect(color(t('evesense.archive.states.error'))).not.toBe(color(t('evesense.archive.states.local_saved')));
  });

  test('collapsing the actions of an open record also closes it', async () => {
    await mount(<EvidenceArchivePanel />);
    await press(byId('open-archive-session-1'));
    expect(has('archive-contents-session-1')).toBe(true);
    await press(byId('archive-actions-session-1'));
    expect(has('archive-contents-session-1')).toBe(false);
    expect(has('remove-archive-session-1')).toBe(false);
  });
});

describe('QuickTaskEditorScreen branches', () => {
  const navigation = () => ({ goBack: jest.fn(), navigate: jest.fn(), dispatch: jest.fn(), popTo: jest.fn() });
  const store = { saveQuickTask: jest.fn(async () => undefined), removeQuickTask: jest.fn(async () => undefined) };
  const task = (overrides: Partial<QuickTask> = {}): QuickTask => ({
    id: 'task-1', templateId: 'expense', templateVersion: 1, name: 'My expenses', pinned: false, reviewBeforeRun: false,
    includeNote: true, feedbackEnabled: false, createdAt: NOW, updatedAt: NOW, ...overrides,
  });
  const render = async (templateId: string, existing?: QuickTask) => {
    const nav = navigation();
    useAppStore.setState({ quickTasks: existing ? [existing] : [], ...store } as never);
    await mount(<QuickTaskEditorScreen navigation={nav as never} route={{ params: { templateId, taskId: existing?.id } } as never} />);
    return nav;
  };
  const header = () => all(props => Boolean(props.header) && 'footer' in props)[0].props.header as { subtitle?: string };
  const dialog = () => all(props => typeof props.onConfirm === 'function' && 'destructive' in props)[0];
  const alerts = () => all(props => props.accessibilityRole === 'alert' && typeof props.children === 'string').map(node => node.props.children);

  beforeEach(() => { useAppStore.setState({ storeHydrationStatus: 'ready' }); mockPrevent.callback = undefined; });

  test('loading and load errors show no form', async () => {
    useAppStore.setState({ storeHydrationStatus: 'loading' });
    await render('expense');
    expect(view!.root.findAllByType(ActivityIndicator).some(node => node.props.accessibilityLabel === t('common.loading'))).toBe(true);
    expect(has('save-quick-task')).toBe(false);
    await act(async () => { useAppStore.setState({ storeHydrationStatus: 'error' }); });
    expect(alerts()).toContain(t('evesense.loadError'));
  });

  test('an unknown template is not found and has no subtitle', async () => {
    await render('no_such_template');
    expect(alerts()).toContain(t('evesense.notFound'));
    expect(header().subtitle).toBeUndefined();
  });

  test('an empty name is refused and the preview falls back to the template title', async () => {
    await render('expense');
    await act(async () => { all(props => props.testID === 'quick-task-name' && typeof props.onChangeText === 'function')[0].props.onChangeText(''); });
    expect(all(props => props.testID === 'quick-task-preview')[0].props.title).toBe(t('evesense.templates.expense.title'));
    await press(byId('save-quick-task'));
    expect(all(props => props.testID === 'quick-task-name' && 'error' in props)[0].props.error).toBe(t('evesense.nameError', { max: QUICK_TASK_NAME_MAX_LENGTH }));
    expect(store.saveQuickTask).not.toHaveBeenCalled();
  });

  test.each([
    [new QuickTaskError('notFound'), 'evesense.notFound'],
    [new Error('disk full'), 'evesense.storageError'],
  ])('a save failure (%s) is explained', async (failure, key) => {
    store.saveQuickTask.mockRejectedValueOnce(failure);
    await render('expense');
    await press(byId('save-quick-task'));
    expect(alerts()).toContain(t(key));
  });

  test('a second save while one is running is ignored, and leaving is not offered meanwhile', async () => {
    const pending = defer<undefined>();
    store.saveQuickTask.mockReturnValueOnce(pending.promise);
    const nav = await render('expense');
    act(() => { byId('save-quick-task').props.onPress(); });
    act(() => { byId('save-quick-task').props.onPress(); });
    expect(store.saveQuickTask).toHaveBeenCalledTimes(1);
    act(() => { mockPrevent.callback!({ data: { action: { type: 'GO_BACK' } } }); });
    expect(dialog().props.visible).toBe(false);
    await act(async () => { pending.resolve(undefined); });
    expect(nav.popTo).toHaveBeenCalledWith('MainTabs', { screen: 'EveSenseHome' });
  });

  test('leaving with changes asks first and then performs the blocked action', async () => {
    const nav = await render('expense');
    await act(async () => { all(props => props.testID === 'quick-task-name' && typeof props.onChangeText === 'function')[0].props.onChangeText('Renamed'); });
    const action = { type: 'GO_BACK' };
    act(() => { mockPrevent.callback!({ data: { action } }); });
    expect(dialog().props).toMatchObject({ visible: true, title: t('evesense.discardTitle'), confirmText: t('evesense.discard'), destructive: true });
    await act(async () => { dialog().props.onConfirm(); });
    expect(nav.dispatch).toHaveBeenCalledWith(action);
    expect(dialog().props.visible).toBe(false);
  });

  test('an existing task shows its archive settings and review-off preview, and can be deleted once', async () => {
    const pending = defer<undefined>();
    store.removeQuickTask.mockReturnValueOnce(pending.promise);
    const archive = { enabled: true, destination: 'local', policyId: 'conversation-v1', includeConversation: true, includeImages: true };
    const nav = await render('expense', task({ archive } as never));
    expect(all(props => props.value === archive && typeof props.onChange === 'function')).not.toHaveLength(0);
    await press(byId('toggle-config-preview'));
    expect(texts()).toContain(t('evesense.previewReviewOff'));
    await press(byId('delete-quick-task'));
    expect(dialog().props).toMatchObject({
      visible: true, title: t('evesense.deleteTitle'), message: t('evesense.deleteMessage'), confirmText: t('evesense.deleteTask'),
    });
    act(() => { dialog().props.onConfirm(); });
    act(() => { dialog().props.onConfirm(); });
    expect(store.removeQuickTask).toHaveBeenCalledTimes(1);
    expect(store.removeQuickTask).toHaveBeenCalledWith('task-1');
    await act(async () => { pending.resolve(undefined); });
    expect(nav.popTo).toHaveBeenCalledTimes(1);
  });

  test('a failed delete is reported', async () => {
    store.removeQuickTask.mockRejectedValueOnce(new Error('locked'));
    await render('expense', task());
    await press(byId('delete-quick-task'));
    await act(async () => { await dialog().props.onConfirm(); });
    expect(alerts()).toContain(t('evesense.storageError'));
    expect(dialog().props.visible).toBe(false);
  });

  test('a calendar task names its own review rule', async () => {
    await render('calendar');
    const review = all(props => props.title === t('evesense.reviewLabel') && 'subtitle' in props)[0];
    expect(review.props.subtitle).toBe(t('evesense.reviewRequired'));
  });

  test('an unknown provider is listed generically and the device choice clears the destination', async () => {
    const odd: AutomationConnection = { id: 'odd', name: 'Odd', provider: 'mystery' as never, webhookUrl: 'https://odd.example.org/x', createdAt: NOW, updatedAt: NOW };
    useAppStore.setState({ connections: [odd] });
    await render('expense');
    const select = () => all(props => Array.isArray(props.options) && typeof props.onSelect === 'function')[0];
    const option = (select().props.options as Array<{ value: string; sublabel: string }>).find(item => item.value === 'odd')!;
    expect(option.sublabel).toBe(`${PROVIDERS.custom.name} · odd.example.org`);
    await act(async () => { select().props.onSelect('odd'); });
    expect(select().props.value).toBe('odd');
    await act(async () => { select().props.onSelect(''); });
    expect(select().props.value).toBe('');
  });
});

describe('WorkflowCatalogPanel branches', () => {
  const fetchCatalog = jest.mocked(fetchWorkflowCatalog);
  const gateway = (id: string): AutomationConnection => ({
    id, name: `Gateway ${id}`, provider: 'gateway', webhookUrl: `https://${id}.example.test/v1/tasks/dispatch`, createdAt: NOW, updatedAt: NOW,
  });
  const render = (query = '') => mount(<WorkflowCatalogPanel query={query} />);

  test('English shows English names', async () => {
    await render('Smart expense');
    expect(texts()).toContain('Smart expense');
  });

  test('a refresh already running is not started twice and the chosen Gateway is used', async () => {
    useAppStore.setState({ connections: [gateway('a'), gateway('b')] });
    const pending = defer<ReturnType<typeof bundledWorkflowCatalog>>();
    fetchCatalog.mockReturnValueOnce(pending.promise);
    await render();
    await act(async () => { all(props => Array.isArray(props.options) && typeof props.onSelect === 'function')[0].props.onSelect('b'); });
    act(() => { byId('refresh-workflow-catalog').props.onPress(); });
    act(() => { byId('refresh-workflow-catalog').props.onPress(); });
    expect(fetchCatalog).toHaveBeenCalledTimes(1);
    expect(fetchCatalog.mock.calls[0][0]).toMatchObject({ id: 'b' });
    await act(async () => { pending.resolve(bundledWorkflowCatalog()); });
    expect(texts().some(value => value.includes(t('evesense.workflowCatalog.remoteSource', { name: 'Gateway b' })))).toBe(true);
  });

  test.each(['resolve', 'reject'] as const)('a refresh that settles (%s) after unmount changes nothing', async outcome => {
    useAppStore.setState({ connections: [gateway('a')] });
    const pending = defer<ReturnType<typeof bundledWorkflowCatalog>>();
    fetchCatalog.mockReturnValueOnce(pending.promise);
    await render();
    act(() => { byId('refresh-workflow-catalog').props.onPress(); });
    const signal = fetchCatalog.mock.calls[0][1] as AbortSignal;
    await act(async () => { view!.unmount(); });
    view = undefined;
    expect(signal.aborted).toBe(true);
    await act(async () => { if (outcome === 'resolve') pending.resolve(bundledWorkflowCatalog()); else pending.reject(new Error('aborted')); });
  });

  test('the card and the setup link both toggle details, and a server guide is shared as a server path', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction } as never);
    jest.spyOn(captureTools, 'copyText').mockResolvedValue(true);
    await render('Smart expense');
    const card = () => all(props => props.testID === 'workflow-expense-copilot' && typeof props.onPress === 'function')[0];
    await press(card());
    expect(has('copy-workflow-guide-expense-copilot')).toBe(true);
    await press(card());
    expect(has('copy-workflow-guide-expense-copilot')).toBe(false);
    await press(byId('workflow-details-expense-copilot'));
    await press(byId('copy-workflow-guide-expense-copilot'));
    expect(share).toHaveBeenCalledWith({ message: 'server/deploy/make/05_UNIVERSAL_ROUTER_SETUP.md' });
    await press(byId('workflow-details-expense-copilot'));
    expect(has('copy-workflow-guide-expense-copilot')).toBe(false);
  });
});

describe('FieldPanel branches', () => {
  const styles = createChatStyles(Colors.light, false, RadiusPresets.sharp, { top: 0, bottom: 0 });
  const handlers = () => ({ onSave: jest.fn(), onSplit: jest.fn(), onClose: jest.fn(), onCategory: jest.fn(), onCustom: jest.fn() });
  const render = (props: Partial<React.ComponentProps<typeof FieldPanel>> & Pick<React.ComponentProps<typeof FieldPanel>, 'field'>) => {
    const all_ = { ...handlers(), value: '', ...props };
    return mount(<FieldPanel styles={styles} {...all_} />).then(() => all_);
  };
  const amount = () => all(props => props.testID === 'field-amount')[0].props.children;
  const key = (value: string) => act(() => { byId(`key-${value}`).props.onPress(); });
  const chip = (label: string) => all(props => props.label === label && typeof props.onPress === 'function')[0];

  test('the keypad builds an amount, strips leading zeros and deletes digits', async () => {
    await render({ field: 'amount' });
    expect(amount()).toBe('0 đ');
    key('0'); key('4'); key('5'); key('000');
    expect(amount()).toBe(formatVnd(45000));
    key('⌫');
    expect(amount()).toBe(formatVnd(4500));
    expect(view!.root.findAll(node => node.props.testID === 'frequent-1').length).toBe(0);
  });

  test('a read value and frequent amounts fill the amount; categories are picked separately', async () => {
    const props = await render({ field: 'amount', suggestion: '120000', frequent: ['30000'], category: t('evesense.chat.categories.food') });
    await press(chip(t('evesense.chat.readValue', { value: formatVnd(120000) })));
    expect(amount()).toBe(formatVnd(120000));
    await press(byId('frequent-30000'));
    expect(amount()).toBe(formatVnd(30000));
    expect(all(props_ => props_.testID === 'amount-category-food' && 'selected' in props_)[0].props.selected).toBe(true);
    await press(byId('amount-category-travel'));
    expect(props.onCategory).toHaveBeenCalledWith(t('evesense.chat.categories.travel'));
    await press(byId('field-save'));
    expect(props.onSave).toHaveBeenCalledWith('30000');
  });

  test('frequent amounts alone still show the chip row, without a read value', async () => {
    await render({ field: 'amount', frequent: ['5000'] });
    expect(has('frequent-5000')).toBe(true);
    expect(all(props => typeof props.label === 'string' && (props.label as string).startsWith(t('evesense.chat.readValue', { value: '' }).trim()))).toHaveLength(0);
  });

  test('splitting needs an amount first', async () => {
    const props = await render({ field: 'split' });
    expect(byId('split-2').props.disabled).toBe(true);
    act(() => { byId('split-2').props.onPress(); });
    expect(props.onSplit).not.toHaveBeenCalled();
    key('9'); key('000');
    act(() => { byId('split-3').props.onPress(); });
    expect(props.onSplit).toHaveBeenCalledWith(t('evesense.chat.splitLine', { total: formatVnd(9000), people: 3, each: formatVnd(3000) }));
    expect(has('field-save')).toBe(false);
  });

  test('type saves at once; category and vendor save the draft', async () => {
    const typed = await render({ field: 'type', value: 'expense' });
    expect(all(props => props.testID === 'field-type-expense' && 'selected' in props)[0].props.selected).toBe(true);
    await press(byId('field-type-calendar'));
    expect(typed.onSave).toHaveBeenCalledWith('calendar');
    expect(has('field-save')).toBe(false);
    await act(async () => { view!.unmount(); });
    const categorised = await render({ field: 'category', value: '' });
    await press(chip(t('evesense.chat.categories.project')));
    expect(all(props => props.label === t('evesense.chat.categories.project') && 'selected' in props)[0].props.selected).toBe(true);
    await press(byId('field-save'));
    expect(categorised.onSave).toHaveBeenCalledWith(t('evesense.chat.categories.project'));
    await act(async () => { view!.unmount(); });
    const vendor = await render({ field: 'vendor', value: '' });
    await act(async () => { all(props => props.testID === 'field-vendor')[0].props.onChangeText('  Corner shop  '); });
    await press(byId('field-save'));
    expect(vendor.onSave).toHaveBeenCalledWith('Corner shop');
  });

  test('a named field needs a name and value, and an existing one can be removed', async () => {
    const added = await render({ field: 'custom', value: '' });
    expect(all(props => props.testID === 'custom-label')[0].props.autoFocus).toBe(true);
    expect(byId('custom-save').props.disabled).toBe(true);
    expect(has('custom-remove')).toBe(false);
    await act(async () => { all(props => props.testID === 'custom-label')[0].props.onChangeText(' Room '); });
    await act(async () => { all(props => props.testID === 'custom-value')[0].props.onChangeText(' 12 '); });
    await press(byId('custom-save'));
    expect(added.onCustom).toHaveBeenCalledWith({ label: 'Room', value: '12' });
    await act(async () => { view!.unmount(); });
    const edited = await render({ field: 'custom', value: '12', custom: { label: 'Room', value: '12' } });
    expect(all(props => props.testID === 'custom-value')[0].props.autoFocus).toBe(true);
    await press(byId('custom-remove'));
    expect(edited.onCustom).toHaveBeenCalledWith(null);
  });
});

describe('LocalQueuePanel branches', () => {
  const event = (id: string, overrides: Partial<QueuedOfflineEvent> = {}, payload: Record<string, unknown> = {}): QueuedOfflineEvent => ({
    id, taskId: 'task', taskName: 'Expenses', templateId: 'expense',
    payload: { eventId: id, note: `Note ${id}`, transcript: `Note ${id}`, inferredIntent: 'expense', ...payload } as never,
    queuedAt: NOW, retryCount: 0, status: 'pending', ...overrides,
  });
  const props = { onChanged: jest.fn(async () => undefined), onAddConnection: jest.fn() };
  const render = (events: QueuedOfflineEvent[]) => mount(<LocalQueuePanel events={events} {...props} />);
  const row = (id: string) => all(p => p.testID === `local-event-${id}` && p.subtitle !== undefined)[0];

  beforeEach(() => { mockReminders.supported = false; mockReminders.list = []; });

  test('rows fall back to the vendor and then the task name', async () => {
    await render([
      event('v', {}, { note: '', transcript: '', data: { fields: { vendor: 'Corner shop' } } }),
      event('n', { taskName: 'Groceries' }, { note: '', transcript: '' }),
    ]);
    expect(row('v').props.title).toBe('Corner shop');
    expect(row('n').props.title).toBe('Groceries');
  });

  test('only a future reminder for the item is shown on its row', async () => {
    mockReminders.supported = true;
    mockReminders.list = [
      { id: 'soon', title: 'x', body: 'y', at: Date.now() + 3600_000 },
      { id: 'past', title: 'x', body: 'y', at: Date.now() - 3600_000 },
    ];
    await render([event('soon'), event('past')]);
    await act(async () => { await Promise.resolve(); });
    const label = t('evesense.queue.reminderAt', { time: '' }).trim();
    expect(row('soon').props.subtitle).toContain(label);
    expect(row('past').props.subtitle).not.toContain(label);
  });

  test('a resend shows syncing on its row and reports a send without a named destination', async () => {
    const pending = defer<{ status: string }>();
    mockResendOne.mockReturnValueOnce(pending.promise);
    useAppStore.setState({ connections: [] });
    await render([event('a')]);
    await press(row('a'));
    const detail = all(p => p.testID === 'local-item-detail')[0];
    act(() => { detail.props.onResend(event('a')); });
    expect(row('a').props.subtitle).toContain(t('evesense.queue.syncing'));
    await act(async () => { pending.resolve({ status: 'sent' }); });
    expect(texts()).toContain(t('evesense.queue.sent', { destination: '' }));
    expect(props.onChanged).toHaveBeenCalled();
  });

  test('confirming the delete dialog with nothing selected does nothing', async () => {
    await render([event('a')]);
    const dialog = all(p => p.title === t('evesense.queue.deleteTitle') && typeof p.onConfirm === 'function')[0];
    expect(dialog.props.visible).toBe(false);
    await act(async () => { await dialog.props.onConfirm(); });
    expect(mockRemove).not.toHaveBeenCalled();
    expect(props.onChanged).not.toHaveBeenCalled();
  });
});
