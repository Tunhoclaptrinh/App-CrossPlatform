import React from 'react';
import { Image, Linking, Share, TextInput } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import * as captureTools from '@/services/device/captureTools';
import type { EvidenceArchiveEntry } from '@/types/evesense';
import { evidenceArchive } from '@/services/evesense/evidenceArchiveStorage';
import { EvidenceArchivePanel } from '@/screens/EveSenseHome/components/EvidenceArchivePanel/EvidenceArchivePanel';
import type { SavedArchive } from '@/screens/EveSenseHome/components/EvidenceArchivePanel/ArchiveContents';

jest.mock('@/services/evesense/evidenceArchiveStorage', () => ({
  evidenceArchive: { read: jest.fn(), remove: jest.fn() },
}));
const read = jest.mocked(evidenceArchive.read);
const remove = jest.mocked(evidenceArchive.remove);
const entry = (suffix = '11111111'): EvidenceArchiveEntry => ({
  id: `session-${suffix}`, revisionId: `rev-${suffix}`, eventId: `event-${suffix}`,
  title: `Hồ sơ ${suffix}`, destination: 'local', status: 'local_saved',
  createdAt: '2026-11-05T02:00:00.000Z', updatedAt: '2026-11-05T02:00:00.000Z',
  bytes: 1024, fileCount: 0,
});
function saved(item: EvidenceArchiveEntry, count = 2): SavedArchive {
  const messages = Array.from({length: count}, (_, index) => ({
    id: `message-${index}`, role: 'user' as const, text: `${item.title} nội dung ${index + 1}`,
    timestamp: item.createdAt,
  }));
  return { entry: item, manifest: {
    version: 1, eventId: item.eventId!, title: item.title, timestamp: item.createdAt,
    destination: item.destination!, policyId: 'conversation-v1', keepsConversation: true,
    files: [], messages,
  }, receipt: undefined, files: [], messages };
}
let view: TestRenderer.ReactTestRenderer;
const text = () => JSON.stringify(view.toJSON());
const rows = () => new Set(view.root.findAll(node => String(node.props.testID ?? '').startsWith('archive-row-')).map(node => node.props.testID));
const button = (id: string) => {
  const node = view.root.findAll(candidate => candidate.props.testID === id && typeof candidate.props.onPress === 'function')[0];
  expect(node).toBeDefined(); return node;
};
async function press(id: string) { await act(async () => { await button(id).props.onPress(); }); }
async function render(onOpenTemplates?: () => void) { await act(async () => { view = TestRenderer.create(<EvidenceArchivePanel onOpenTemplates={onOpenTemplates} />); }); }
beforeEach(async () => {
  await i18n.changeLanguage('vi');
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', reduceMotion: true, evidenceArchiveEntries: [entry(), entry('22222222')] });
  read.mockReset(); remove.mockReset();
  read.mockImplementation(async id => saved(useAppStore.getState().evidenceArchiveEntries.find(item => item.id === id)!));
  remove.mockImplementation(async id => { useAppStore.setState({ evidenceArchiveEntries: useAppStore.getState().evidenceArchiveEntries.filter(item => item.id !== id) }); });
});
afterEach(async () => { if (view) await act(async () => view.unmount()); jest.restoreAllMocks(); });

test('searches accent-insensitive metadata without opening every archive or pretending pending Drive is saved', async () => {
  const cloud = {...entry('22222222'), destination: 'both' as const, status: 'cloud_pending' as const};
  useAppStore.setState({ evidenceArchiveEntries: [entry(), cloud] });
  await render();
  expect(read).not.toHaveBeenCalled();
  expect(text()).toContain('Chưa xác nhận Drive');
  expect(view.root.findAllByType(TextInput)).toHaveLength(0);
  await press('archive-toggle-search');
  await act(async () => view.root.findByType(TextInput).props.onChangeText('HO SO event-22222222'));
  expect(rows().size).toBe(1);
  expect(read).not.toHaveBeenCalled();
  await press('archive-toggle-search');
  expect(rows().size).toBe(2);
  expect(view.root.findAllByType(TextInput)).toHaveLength(0);
});

test('opens and closes the selected record and keeps full conversation export beyond its preview', async () => {
  const data = saved(entry(), 24);
  read.mockResolvedValue(data);
  const share = jest.spyOn(Share, 'share').mockResolvedValue({action: Share.dismissedAction, activityType: undefined});
  await render(); await press(`open-archive-${data.entry.id}`);
  expect(text()).toContain('Đóng hồ sơ');
  expect(text()).not.toContain(data.messages[23].text);
  await press('share-archive-conversation');
  expect(share.mock.calls[0][0].message).toContain(data.messages[23].text);
  await press('archive-more-messages'); await press('archive-more-messages');
  expect(text()).toContain(data.messages[23].text);
  await press('archive-collapse-messages');
  expect(text()).not.toContain(data.messages[23].text);
  await press(`open-archive-${data.entry.id}`);
  expect(text()).not.toContain(data.messages[0].text);
});

test('removing B requires confirmation and does not close A currently being read', async () => {
  await render(); await press(`open-archive-${entry().id}`);
  await press(`archive-actions-${entry('22222222').id}`);
  expect(read).toHaveBeenCalledTimes(1);
  await press(`remove-archive-${entry('22222222').id}`);
  expect(remove).not.toHaveBeenCalled();
  await press(`cancel-remove-archive-${entry('22222222').id}`);
  expect(remove).not.toHaveBeenCalled();
  await press(`remove-archive-${entry('22222222').id}`);
  await press(`confirm-remove-archive-${entry('22222222').id}`);
  expect(remove).toHaveBeenCalledWith(entry('22222222').id);
  expect(text()).toContain(`${entry().title} nội dung 1`);
  expect(rows().size).toBe(1);
});

test('delete failure preserves the record and uses a delete-specific recoverable error', async () => {
  remove.mockRejectedValueOnce(new Error('disk full'));
  await render(); await press(`open-archive-${entry().id}`);
  await press(`remove-archive-${entry().id}`);
  await press(`confirm-remove-archive-${entry().id}`);
  expect(rows().size).toBe(2);
  expect(text()).toContain('Chưa xóa được bản trên thiết bị');
  expect(text()).toContain(`${entry().title} nội dung 1`);
  await press(`confirm-remove-archive-${entry().id}`);
  expect(remove).toHaveBeenCalledTimes(2);
  expect(rows().size).toBe(1);
});

test('read failure for B keeps the successfully opened A and never dispatches or retries automatically', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch');
  await render(); await press(`open-archive-${entry().id}`);
  read.mockRejectedValueOnce(new Error('checksum mismatch'));
  await press(`open-archive-${entry('22222222').id}`);
  expect(text()).toContain('Chưa mở được hồ sơ này');
  expect(text()).toContain(`${entry().title} nội dung 1`);
  expect(read).toHaveBeenCalledTimes(2);
  expect(fetch).not.toHaveBeenCalled();
});

test('rapid share taps start one sheet and report a share-specific failure', async () => {
  let rejectShare: (reason: Error) => void = () => undefined;
  const share = jest.spyOn(Share, 'share').mockImplementation(() => new Promise((_, reject) => { rejectShare = reject; }));
  await render(); await press(`open-archive-${entry().id}`);
  const shareButton = button('share-archive-conversation');
  let first: Promise<void> | undefined;
  await act(async () => { first = shareButton.props.onPress(); await shareButton.props.onPress(); });
  expect(share).toHaveBeenCalledTimes(1);
  await act(async () => { rejectShare(new Error('share unavailable')); await first; });
  expect(text()).toContain('Chưa mở được trình chia sẻ');
  expect(text()).toContain(`${entry().title} nội dung 1`);
});

test('Drive-only media stays metadata-only and opens a validated Drive link only on demand', async () => {
  const cloud = {...entry(), destination: 'drive' as const, status: 'cloud_saved' as const, fileCount: 1, cloudFileIds: ['unit_drive_file']};
  useAppStore.setState({evidenceArchiveEntries: [cloud]});
  const data = saved(cloud, 0);
  data.files = [{sourceId: 'photo', displayName: 'cloud.jpg', mimeType: 'image/jpeg', bytes: 10, uri: undefined, preview: undefined}];
  read.mockResolvedValue(data);
  const link = jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('browser unavailable'));
  await render(); await press(`open-archive-${cloud.id}`);
  expect(text()).toContain('không giữ bytes media');
  expect(view.root.findAllByType(Image)).toHaveLength(0);
  expect(link).not.toHaveBeenCalled();
  await press(`archive-drive-${cloud.id}-0`);
  expect(link).toHaveBeenCalledWith('https://drive.google.com/file/d/unit_drive_file/view');
  expect(text()).toContain('Chưa mở được Google Drive');
});

test('a late read after unmount cannot reopen the archive', async () => {
  let resolveRead: (value: SavedArchive) => void = () => undefined;
  read.mockImplementationOnce(() => new Promise(resolve => { resolveRead = resolve; }));
  await render();
  let request: Promise<void> | undefined;
  await act(async () => { request = button(`open-archive-${entry().id}`).props.onPress(); });
  await act(async () => view.unmount());
  await act(async () => { resolveRead(saved(entry())); await request; });
  expect(view.toJSON()).toBeNull();
});

test('stale revision reads are rejected rather than shown as the current saved record', async () => {
  let resolveRead: (value: SavedArchive) => void = () => undefined;
  read.mockImplementationOnce(() => new Promise(resolve => { resolveRead = resolve; }));
  await render();
  let request: Promise<void> | undefined;
  await act(async () => { request = button(`open-archive-${entry().id}`).props.onPress(); });
  await act(async () => { useAppStore.setState({evidenceArchiveEntries: [{...entry(), revisionId: 'rev-33333333'}]}); });
  await act(async () => { resolveRead(saved(entry())); await request; });
  expect(text()).toContain('Chưa mở được hồ sơ này');
  expect(text()).not.toContain(`${entry().title} nội dung 1`);
});

test('pages metadata without reading files, supports collapse, and offers an explicit first-use template action', async () => {
  const many = Array.from({length: 15}, (_, index) => entry(String(index + 1).padStart(8, '0')));
  useAppStore.setState({evidenceArchiveEntries: many});
  await render(); expect(rows().size).toBe(3);
  await press('archive-show-more'); expect(rows().size).toBe(13);
  await press('archive-show-more'); expect(rows().size).toBe(15);
  await press('archive-show-less'); expect(rows().size).toBe(3);
  expect(read).not.toHaveBeenCalled();
  await act(async () => { useAppStore.setState({evidenceArchiveEntries: []}); });
  await act(async () => view.unmount());
  const templates = jest.fn(); await render(templates);
  await press('archive-browse-templates'); expect(templates).toHaveBeenCalledTimes(1);
  await press('archive-about'); expect(text()).toContain('256 MiB/200');
});

test('English record details use singular message/file labels and readable binary units', async () => {
  const item = {...entry(), fileCount: 1};
  useAppStore.setState({evidenceArchiveEntries: [item]});
  const data = saved(item, 1);
  const file = {sourceId: 'unit-text', displayName: 'unit.txt', mimeType: 'text/plain' as const, bytes: 9};
  data.files = [{...file, uri: 'file:///unit-owned/media-0.txt', preview: 'unit text'}];
  data.manifest.files = [file];
  read.mockResolvedValue(data);
  await i18n.changeLanguage('en');
  await render(); await press(`open-archive-${item.id}`);
  expect(text()).toContain('Conversation · 1 message');
  expect(text()).not.toContain('Conversation · 1 messages');
  expect(text()).toContain('Evidence · 1 file');
  expect(text()).toContain('1 KiB');
});

test('a record that cannot be read can still be removed from its row actions', async () => {
  read.mockRejectedValue(new Error('checksum mismatch'));
  await render();
  await press(`archive-actions-${entry().id}`);
  expect(read).not.toHaveBeenCalled();
  await press(`remove-archive-${entry().id}`);
  await press(`confirm-remove-archive-${entry().id}`);
  expect(remove).toHaveBeenCalledWith(entry().id);
  expect(rows().size).toBe(1);
});

test('record details show a short event id and copy the full one', async () => {
  const item = {...entry(), eventId: 'event-1234567890-abcdef'};
  useAppStore.setState({evidenceArchiveEntries: [item]});
  read.mockResolvedValue(saved(item, 1));
  const copy = jest.spyOn(captureTools, 'copyText').mockResolvedValue(true);
  await render(); await press(`open-archive-${item.id}`);
  expect(text()).toContain('event-12…');
  expect(text()).not.toContain('abcdef');
  await press('archive-copy-event-id');
  expect(copy).toHaveBeenCalledWith('event-1234567890-abcdef');
});
