import { hashString } from '@/utils/crypto';
import {
  ARCHIVE_QUOTA,
  createEvidenceArchive,
  serializeArchiveConversation,
} from '@/services/evesense/evidenceArchive';
import type {
  ArchiveFilePort,
  ArchiveIndexPort,
  ArchiveInput,
  ArchiveReceipt,
} from '@/services/evesense/evidenceArchive';
import type { EvidenceArchiveEntry } from '@/types/evesense';
import { parseStoredEvidenceArchiveEntries } from '@/utils/evesense';

const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';
const timestamp = '2026-11-05T03:00:00.000Z';
const input: ArchiveInput = {
  eventId: 'archive-test-event',
  title: 'QA Archive',
  settings: {
    enabled: true,
    destination: 'both',
    policyId: 'expense-evidence-v1',
    includeConversation: true,
    includeImages: true,
  },
  conversation: [
    { id: 'user-one', role: 'user', text: 'Receipt 65000 VND', timestamp },
  ],
  imageBase64: PNG,
  imageMimeType: 'image/png',
  files: [
    {
      id: 'txt-one',
      name: 'notes.txt',
      mimeType: 'text/plain',
      base64: 'dGVzdA==',
      byteLength: 4,
      textContent: 'test',
    },
  ],
};
const receipt: ArchiveReceipt = {
  timestamp,
  processingState: 'completed',
  httpStatus: 200,
  cloudFileIds: ['proof_id', 'request_id'],
  reply: {
    id: 'reply-one',
    role: 'assistant',
    text: 'Actual correlated reply',
    timestamp,
  },
};

const byteString = (bytes: Uint8Array) =>
  Array.from(bytes, byte => String.fromCharCode(byte)).join('');
const encodeText = (text: string) =>
  Uint8Array.from(unescape(encodeURIComponent(text)), char =>
    char.charCodeAt(0),
  );
const decodeText = (bytes: Uint8Array) =>
  decodeURIComponent(escape(byteString(bytes)));
function decodeBase64(value: string) {
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const bytes: number[] = [];
  let bits = 0,
    buffer = 0;
  for (const char of value.replace(/[=]+$/, '')) {
    buffer = buffer * 64 + alphabet.indexOf(char);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push(Math.floor(buffer / 2 ** bits) % 256);
      buffer %= 2 ** bits;
    }
  }
  return new Uint8Array(bytes);
}

function harness() {
  const disk = new Map<string, Uint8Array | null>();
  let state: EvidenceArchiveEntry[] = [];
  const readBuffer = (path: string) => {
    const value = disk.get(path);
    if (!value) throw new Error('not found');
    return value;
  };
  const fs: ArchiveFilePort = {
    mkdir: async path => {
      disk.set(path, null);
    },
    exists: async path => disk.has(path),
    write: async (path, value, encoding) => {
      disk.set(
        path,
        encoding === 'base64' ? decodeBase64(value) : encodeText(value),
      );
    },
    read: async path => decodeText(readBuffer(path)),
    size: async path => readBuffer(path).length,
    hash: async path => hashString(byteString(readBuffer(path))),
    freeBytes: async () => 1024 ** 3,
    usedBytes: async () =>
      [...disk.values()].reduce((sum, value) => sum + (value?.length ?? 0), 0),
    uri: path => `file:///private/EveSense/archives/${path}`,
    move: async (from, to) => {
      for (const [key, value] of [...disk])
        if (key === from || key.startsWith(from + '/')) {
          disk.set(to + key.slice(from.length), value);
          disk.delete(key);
        }
    },
    remove: async path => {
      for (const key of [...disk.keys()])
        if (key === path || key.startsWith(path + '/')) disk.delete(key);
    },
  };
  const index: ArchiveIndexPort = {
    read: () => state,
    replace: async next => {
      state = parseStoredEvidenceArchiveEntries(next);
    },
  };
  const archive = createEvidenceArchive(fs, index);
  return { fs, index, archive, disk };
}

test('real bytes, ordered messages and receipt survive a new archive instance without source cache paths', async () => {
  const h = harness();
  const saved = await h.archive.save(input);
  await h.archive.markAttempted(saved.id);
  await h.archive.finish(saved.id, receipt, true);
  const restarted = createEvidenceArchive(h.fs, h.index);
  const opened = await restarted.read(saved.id);
  expect(opened.messages.map(m => m.text)).toEqual([
    'Receipt 65000 VND',
    'Actual correlated reply',
  ]);
  expect(opened.entry).toMatchObject({
    status: 'cloud_saved',
    attempted: true,
    fileCount: 2,
  });
  expect(opened.files[0].sha256).toBe(
    '8c5e8b38245f34f123eb77ccc202a8c7fe4e95ee7a9e1b1006a9e3b801cbd43b',
  );
  expect(h.disk.get(`${saved.id}/${saved.revisionId}/media-0.png`)).toEqual(
    decodeBase64(PNG),
  );
  expect(
    decodeText(h.disk.get(`${saved.id}/${saved.revisionId}/media-1.txt`)!),
  ).toBe('test');
  expect(JSON.stringify(h.index.read())).not.toContain('Receipt 65000');
  expect(JSON.stringify(h.index.read())).not.toContain(PNG);
});

test('failed index commit removes only the new revision and preserves the previous record', async () => {
  const h = harness();
  const saved = await h.archive.save(input);
  const before = new Map(h.disk);
  jest.spyOn(h.index, 'replace').mockRejectedValueOnce(new Error('disk full'));
  await expect(h.archive.save({ ...input, title: 'Changed' })).rejects.toThrow(
    'disk full',
  );
  expect(h.disk).toEqual(before);
  expect((await h.archive.read(saved.id)).entry.title).toBe('QA Archive');
});

test('Vietnamese and emoji remain readable after UTF-8 persistence', async () => {
  const h = harness();
  const text = 'Hóa đơn cà phê ☕ 65.000đ';
  const saved = await h.archive.save({
    ...input,
    conversation: [{ ...input.conversation![0], text }],
  });
  expect(
    (await createEvidenceArchive(h.fs, h.index).read(saved.id)).messages[0]
      .text,
  ).toBe(text);
});

test('first-write failure leaves no files or index, and concurrent saves do not lose entries', async () => {
  const h = harness();
  jest
    .spyOn(h.index, 'replace')
    .mockRejectedValueOnce(new Error('index unavailable'));
  await expect(h.archive.save(input)).rejects.toThrow();
  expect(h.disk.size).toBe(0);
  expect(h.index.read()).toEqual([]);
  await Promise.all([
    h.archive.save(input),
    h.archive.save({ ...input, eventId: 'second-event' }),
  ]);
  expect(h.index.read()).toHaveLength(2);
});

test('capacity includes physical orphan bytes and rejects low free space without deleting data', async () => {
  const h = harness();
  jest.spyOn(h.fs, 'usedBytes').mockResolvedValue(ARCHIVE_QUOTA);
  await expect(h.archive.save(input)).rejects.toThrow('archiveFull');
  expect(h.disk.size).toBe(0);
  jest.mocked(h.fs.usedBytes).mockResolvedValue(0);
  jest.spyOn(h.fs, 'freeBytes').mockResolvedValue(1);
  await expect(h.archive.save(input)).rejects.toThrow('archiveFull');
  expect(h.index.read()).toEqual([]);
});

test('an attempted event cannot be rewritten or implicitly resent', async () => {
  const h = harness();
  const saved = await h.archive.save(input);
  await h.archive.markAttempted(saved.id);
  const before = new Map(h.disk);
  await expect(
    h.archive.save({ ...input, title: 'Different' }),
  ).rejects.toThrow('archiveAlreadyAttempted');
  expect(h.disk).toEqual(before);
});

test('opted-out conversations and images never enter the local record or receipt', async () => {
  const h = harness();
  const saved = await h.archive.save({
    ...input,
    files: [],
    settings: {
      ...input.settings,
      includeConversation: false,
      includeImages: false,
    },
  });
  await h.archive.finish(saved.id, receipt, false);
  const opened = await h.archive.read(saved.id);
  expect(opened.messages).toEqual([]);
  expect(opened.files).toEqual([]);
  expect(
    [...h.disk.values()]
      .filter(Boolean)
      .map(value => (value ? decodeText(value) : ''))
      .join(),
  ).not.toContain('Receipt 65000');
  expect(opened.receipt?.reply).toBeUndefined();
});

test('Drive-only retains no local conversation or binary media', async () => {
  const h = harness();
  const saved = await h.archive.save({
    ...input,
    settings: { ...input.settings, destination: 'drive' },
  });
  await h.archive.finish(saved.id, receipt, true);
  const opened = await h.archive.read(saved.id);
  expect(opened.messages).toEqual([]);
  expect(opened.files.every(file => file.uri === undefined)).toBe(true);
  expect([...h.disk.keys()].some(key => key.includes('/media-'))).toBe(false);
});

test('receipt failure retains the committed request and attempted marker', async () => {
  const h = harness();
  const saved = await h.archive.save(input);
  await h.archive.markAttempted(saved.id);
  const before = new Map(h.disk);
  jest.spyOn(h.index, 'replace').mockRejectedValueOnce(new Error('full'));
  await expect(h.archive.finish(saved.id, receipt, true)).rejects.toThrow(
    'full',
  );
  expect(h.disk).toEqual(before);
  expect(h.index.read()[0]).toMatchObject({
    attempted: true,
    status: 'cloud_pending',
  });
});

test('checksum mismatch is visible instead of showing corrupted media', async () => {
  const h = harness();
  const saved = await h.archive.save(input);
  const path = `${saved.id}/${saved.revisionId}/media-0.png`;
  const bytes = new Uint8Array(h.disk.get(path)!);
  bytes[0] = (bytes[0] + 1) % 256;
  h.disk.set(path, bytes);
  await expect(h.archive.read(saved.id)).rejects.toThrow('archiveCorrupt');
  expect(h.index.read()).toHaveLength(1);
});

test('failed deletion rolls back the directory when index persistence fails', async () => {
  const h = harness();
  const saved = await h.archive.save(input);
  const before = new Map(h.disk);
  jest
    .spyOn(h.index, 'replace')
    .mockRejectedValueOnce(new Error('storage unavailable'));
  await expect(h.archive.remove(saved.id)).rejects.toThrow();
  expect(h.disk).toEqual(before);
  expect((await h.archive.read(saved.id)).files).toHaveLength(2);
});

test('failed file deletion restores a visible index so the user can retry', async () => {
  const h = harness();
  const saved = await h.archive.save(input);
  jest.spyOn(h.fs, 'remove').mockRejectedValueOnce(new Error('file busy'));
  await expect(h.archive.remove(saved.id)).rejects.toThrow('file busy');
  expect(h.index.read()[0].id).toBe(saved.id);
  await h.archive.remove(saved.id);
  expect(h.index.read()).toEqual([]);
  expect(h.disk.size).toBe(0);
});

test('deleting one record leaves another intact, with no automatic cloud deletion', async () => {
  const h = harness();
  const first = await h.archive.save(input);
  const second = await h.archive.save({ ...input, eventId: 'other-event' });
  await h.archive.remove(first.id);
  expect((await h.archive.read(second.id)).files).toHaveLength(2);
  expect(h.index.read()).toHaveLength(1);
});

test('unsafe stored paths and duplicate message IDs are rejected before file access', async () => {
  const h = harness();
  await expect(h.archive.read('../outside')).rejects.toThrow('archiveNotFound');
  const message = input.conversation![0];
  expect(() => serializeArchiveConversation([message, message])).toThrow(
    'archiveTooLarge',
  );
  expect(() =>
    parseStoredEvidenceArchiveEntries([{ id: 'session-../../secret' }]),
  ).toThrow();
});
