import { parseReceiptText } from '../src/services/ai/localParser';
import {
  BUILTIN_EXTENSIONS,
  getExtensionsByCategory,
  getStandaloneReadyExtensions,
  getSelfHostReadyExtensions,
} from '../src/extensions/registry';
import { offlineQueue } from '../src/services/evesense/offlineQueue';
import type { QuickTask } from '../src/types/evesense';
import type { DispatchTaskPayload } from '../src/services/evesense/dispatcher';

describe('Local Intelligent Parser & Offline Vault', () => {
  it('extracts VND amounts accurately with dot, k and VND symbol', () => {
    const res1 = parseReceiptText('Hóa đơn Highlands Coffee 175.000đ ngày 03/11/2026');
    expect(res1.totalAmount).toBe(175000);
    expect(res1.formattedAmount).toContain('175.000');
    expect(res1.vendor).toBe('Highlands Coffee');
    expect(res1.confidence).toBeGreaterThan(0.7);

    const res2 = parseReceiptText('Ăn trưa Phúc Long hết 65k');
    expect(res2.totalAmount).toBe(65000);
    expect(res2.vendor).toContain('Phúc Long');

    const res3 = parseReceiptText('Petrolimex đổ xăng 2.500.000 VNĐ');
    expect(res3.totalAmount).toBe(2500000);
    expect(res3.vendor).toBe('Petrolimex');
  });

  it('detects tax identification number (MST) and transaction date', () => {
    const sample = 'Công ty TNHH ABC MST: 0312345678 Ngày: 15/10/2026 Tổng tiền: 500.000';
    const parsed = parseReceiptText(sample);
    expect(parsed.taxId).toBe('0312345678');
    expect(parsed.date).toBe('15/10/2026');
    expect(parsed.totalAmount).toBe(500000);
  });

  it('handles text without entities safely without crashing', () => {
    const parsed = parseReceiptText('');
    expect(parsed.totalAmount).toBeUndefined();
    expect(parsed.vendor).toBeUndefined();
    expect(parsed.confidence).toBe(0);
  });
});

describe('EveSense Extension Registry', () => {
  it('loads all built-in extensions with valid metadata', () => {
    expect(BUILTIN_EXTENSIONS.length).toBeGreaterThanOrEqual(6);
    BUILTIN_EXTENSIONS.forEach(ext => {
      expect(ext.id).toBeDefined();
      expect(ext.name).toBeDefined();
      expect(ext.version).toBeDefined();
      expect(ext.capabilities.length).toBeGreaterThan(0);
    });
  });

  it('filters extensions by category correctly', () => {
    const processors = getExtensionsByCategory('processor');
    expect(processors.length).toBeGreaterThanOrEqual(2);
    processors.forEach(p => expect(p.category).toBe('processor'));

    const triggers = getExtensionsByCategory('trigger');
    expect(triggers.length).toBeGreaterThanOrEqual(1);
    triggers.forEach(t => expect(t.category).toBe('trigger'));

    const all = getExtensionsByCategory('all');
    expect(all.length).toBe(BUILTIN_EXTENSIONS.length);
  });

  it('queries standalone and self-host ready extensions', () => {
    const standalone = getStandaloneReadyExtensions();
    expect(standalone.length).toBeGreaterThanOrEqual(3);
    standalone.forEach(ext => expect(ext.standaloneSupported).toBe(true));

    const selfHost = getSelfHostReadyExtensions();
    expect(selfHost.length).toBeGreaterThanOrEqual(4);
    selfHost.forEach(ext => expect(ext.selfHostSupported).toBe(true));
  });
});

describe('Offline Queue Service', () => {
  const dummyTask: QuickTask = {
    id: 'task-offline-1',
    name: 'Hóa đơn taxi Mai Linh',
    templateId: 'expense',
    templateVersion: 1,
    pinned: false,
    reviewBeforeRun: false,
    includeNote: true,
    feedbackEnabled: true,
    createdAt: '2026-11-03T10:00:00.000Z',
    updatedAt: '2026-11-03T10:00:00.000Z',
  };

  const dummyPayload: DispatchTaskPayload = {
    capturedAt: '2026-11-03T10:00:00.000Z',
    triggerSource: 'shake_gesture',
    sensorContext: {
      motion: 'shake_detected',
      batteryLevel: 90,
    },
    note: 'Đi gặp khách hàng',
    data: {
      category: 'expense',
      extractedAmount: '120.000 đ',
    },
  };

  beforeEach(async () => {
    await offlineQueue.clearAll();
  });

  it('enqueues and retrieves tasks locally', async () => {
    await offlineQueue.enqueue(dummyTask, dummyPayload);

    const queue = await offlineQueue.getQueue();
    expect(queue.length).toBe(1);
    expect(queue[0].taskName).toBe('Hóa đơn taxi Mai Linh');
    expect(queue[0].status).toBe('pending');
  });

  it('marks synced and clears synced correctly', async () => {
    const item = await offlineQueue.enqueue(dummyTask, dummyPayload);
    await offlineQueue.markSynced(item.id);

    let queue = await offlineQueue.getQueue();
    expect(queue[0].status).toBe('synced');

    await offlineQueue.clearSynced();
    queue = await offlineQueue.getQueue();
    expect(queue.length).toBe(0);
  });
});
