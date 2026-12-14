import AsyncStorage from '@react-native-async-storage/async-storage';
import { contentFingerprint, DUPLICATE_WINDOW_MS, findRecentDuplicate } from '@/services/evesense/duplicateGuard';
import { dispatchHistory, dispatchTrackedTask } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import type { QuickTask } from '@/types/evesense';

const task: QuickTask = { id: 'task', name: 'Chi phí', templateId: 'expense', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
const now = new Date('2026-12-14T08:00:00.000Z');
const entry = (over: Partial<DispatchHistoryEntry>): DispatchHistoryEntry => ({
  eventId: 'earlier', taskName: 'Chi phí', destination: 'My Make', timestamp: new Date(now.getTime() - 60_000).toISOString(),
  processingState: 'completed', ...over,
});

beforeEach(async () => { await AsyncStorage.clear(); });

describe('contentFingerprint', () => {
  test('is a stable SHA-256 hex string', () => {
    const fp = contentFingerprint('task', { transcript: 'Đổ xăng 200k' });
    expect(fp).toMatch(/^[0-9a-f]{64}$/);
    expect(contentFingerprint('task', { transcript: 'Đổ xăng 200k' })).toBe(fp);
  });

  test('ignores case and extra spaces but not Vietnamese accents', () => {
    const fp = contentFingerprint('task', { transcript: 'Đổ xăng 200k' });
    expect(contentFingerprint('task', { transcript: '  đổ   XĂNG 200k ' })).toBe(fp);
    expect(contentFingerprint('task', { transcript: 'Đổ xang 200k' })).not.toBe(fp);
  });

  test('differs by task, amount and photo', () => {
    const fp = contentFingerprint('task', { transcript: 'Đổ xăng 200k', imageBase64: 'AAAA' });
    expect(contentFingerprint('other', { transcript: 'Đổ xăng 200k', imageBase64: 'AAAA' })).not.toBe(fp);
    expect(contentFingerprint('task', { transcript: 'Đổ xăng 300k', imageBase64: 'AAAA' })).not.toBe(fp);
    expect(contentFingerprint('task', { transcript: 'Đổ xăng 200k', imageBase64: 'BBBB' })).not.toBe(fp);
  });

  test('includes confirmed draft fields', () => {
    const base = { transcript: 'Hóa đơn', data: { fields: { amount: '200000' } } };
    expect(contentFingerprint('task', base)).not.toBe(
      contentFingerprint('task', { ...base, data: { fields: { amount: '250000' } } }),
    );
  });

  test('has nothing to compare for an empty capture', () => {
    expect(contentFingerprint('task', { transcript: '   ' })).toBeUndefined();
    expect(contentFingerprint('task', { data: { fields: {} } })).toBeUndefined();
  });
});

describe('findRecentDuplicate', () => {
  const fp = contentFingerprint('task', { transcript: 'Đổ xăng 200k' })!;

  test('finds the same content sent a minute ago as another capture', () => {
    expect(findRecentDuplicate([entry({ fingerprint: fp })], fp, 'new', now)).toMatchObject({ eventId: 'earlier' });
  });

  test('does not warn for a resend of the same capture', () => {
    expect(findRecentDuplicate([entry({ fingerprint: fp })], fp, 'earlier', now)).toBeUndefined();
  });

  test('does not warn outside the window or for other content', () => {
    const old = new Date(now.getTime() - DUPLICATE_WINDOW_MS - 1).toISOString();
    expect(findRecentDuplicate([entry({ fingerprint: fp, timestamp: old })], fp, 'new', now)).toBeUndefined();
    expect(findRecentDuplicate([entry({ fingerprint: 'f'.repeat(64) })], fp, 'new', now)).toBeUndefined();
    expect(findRecentDuplicate([entry({})], fp, 'new', now)).toBeUndefined();
    expect(findRecentDuplicate([entry({ fingerprint: fp })], undefined, 'new', now)).toBeUndefined();
  });
});

test('the history keeps the fingerprint but never the content', async () => {
  const result = await dispatchTrackedTask(undefined, task, { eventId: 'local-1', transcript: 'Đổ xăng 200k', routingMode: 'edge_local' });
  expect(result.historySaved).toBe(true);
  const [saved] = await dispatchHistory.read();
  expect(saved.fingerprint).toBe(contentFingerprint('task', { eventId: 'local-1', transcript: 'Đổ xăng 200k', routingMode: 'edge_local' }));
  expect(JSON.stringify(saved)).not.toContain('xăng');
});
