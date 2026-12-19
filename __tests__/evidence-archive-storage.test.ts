import type { ArchiveFilePort, ArchiveIndexPort } from '@/services/evesense/evidenceArchive';

// Capture the ports the storage module builds instead of running the real archive.
jest.mock('@/services/evesense/evidenceArchive', () => ({
  createEvidenceArchive: (fs: unknown, index: unknown) => ({ fs, index }),
}));

type Node = { type: 'file'; size: number; data: string } | { type: 'directory' } | { type: 'other' };
const disk = new Map<string, Node>();
const DOCS = '/data/docs';
const ROOT = `${DOCS}/EveSense/archives`;

const mockFileSystem = {
  exists: jest.fn(async (p: string) => disk.has(p)),
  mkdir: jest.fn(async (p: string) => {
    disk.set(p, { type: 'directory' });
  }),
  writeFile: jest.fn(async (p: string, data: string) => {
    disk.set(p, { type: 'file', size: data.length, data });
  }),
  readFile: jest.fn(async (p: string) => {
    const node = disk.get(p);
    if (node?.type !== 'file') throw new Error('ENOENT');
    return node.data;
  }),
  mv: jest.fn(async (from: string, to: string) => {
    const node = disk.get(from);
    if (!node) throw new Error('ENOENT');
    disk.delete(from);
    disk.set(to, node);
  }),
  unlink: jest.fn(async (p: string) => {
    disk.delete(p);
  }),
  stat: jest.fn(async (p: string) => {
    const node = disk.get(p);
    if (!node) throw new Error('ENOENT');
    return { type: node.type, size: node.type === 'file' ? node.size : 0 };
  }),
  hash: jest.fn(async () => 'ABCDEF0123'),
  df: jest.fn(async () => ({ internal_free: 5_000_000, internal_total: 9_000_000 })),
  ls: jest.fn(async (folder: string) => {
    const prefix = `${folder}/`;
    return [...disk.keys()]
      .filter(key => key.startsWith(prefix) && !key.slice(prefix.length).includes('/'))
      .map(key => key.slice(prefix.length));
  }),
};
jest.mock(
  'react-native-file-access',
  () => ({ Dirs: { DocumentDir: '/data/docs' }, FileSystem: mockFileSystem }),
  { virtual: true },
);

const mockState = {
  evidenceArchiveEntries: [{ id: 'one' }],
  replaceEvidenceArchiveEntries: jest.fn(async () => undefined),
};
jest.mock('@/hooks/useAppStore', () => ({ useAppStore: { getState: () => mockState } }));

const { evidenceArchive } = require('@/services/evesense/evidenceArchiveStorage') as {
  evidenceArchive: { fs: ArchiveFilePort; index: ArchiveIndexPort };
};
const { fs, index } = evidenceArchive;

const SESSION = 'session-0123abcd';

beforeEach(() => {
  disk.clear();
  jest.clearAllMocks();
});

describe('archive paths', () => {
  it.each([
    [SESSION],
    [`${SESSION}/note.txt`],
    [`${SESSION}/files/photo_1.jpg`],
    ['trash-0123abcd-9876-ffff'],
    [`trash-${'a'.repeat(64)}/x`],
  ])('accepts %s', relative => {
    expect(fs.uri(relative)).toBe(`file://${ROOT}/${relative}`);
  });

  it.each([
    ['../escape'],
    ['session-0123abcd/../../etc'],
    ['session-0123abcd/./x'],
    ['session-short'],
    ['session-XYZ12345'],
    [`session-${'a'.repeat(65)}`],
    ['other-0123abcd'],
    ['/session-0123abcd'],
    ['session-0123abcd/'],
    ['session-0123abcd/bad name'],
    ['session-0123abcd/ünicode'],
    [''],
  ])('refuses %j', relative => {
    expect(() => fs.uri(relative)).toThrow('invalidArchivePath');
  });

  it('refuses bad paths before touching the disk', async () => {
    await expect(async () => fs.read('../secret')).rejects.toThrow('invalidArchivePath');
    expect(mockFileSystem.readFile).not.toHaveBeenCalled();
  });
});

describe('file operations', () => {
  it('creates the archive root and the folder once', async () => {
    await fs.mkdir(SESSION);
    expect(disk.get(`${DOCS}/EveSense`)).toEqual({ type: 'directory' });
    expect(disk.get(ROOT)).toEqual({ type: 'directory' });
    expect(disk.get(`${ROOT}/${SESSION}`)).toEqual({ type: 'directory' });
    mockFileSystem.mkdir.mockClear();
    await fs.mkdir(SESSION);
    expect(mockFileSystem.mkdir).not.toHaveBeenCalled();
  });

  it('writes, reads, sizes and removes a file inside the root', async () => {
    await fs.write(`${SESSION}/a.txt`, 'hello', 'utf8');
    expect(mockFileSystem.writeFile).toHaveBeenCalledWith(`${ROOT}/${SESSION}/a.txt`, 'hello', 'utf8');
    expect(await fs.exists(`${SESSION}/a.txt`)).toBe(true);
    expect(await fs.read(`${SESSION}/a.txt`)).toBe('hello');
    expect(mockFileSystem.readFile).toHaveBeenCalledWith(`${ROOT}/${SESSION}/a.txt`, 'utf8');
    expect(await fs.size(`${SESSION}/a.txt`)).toBe(5);
    await fs.remove(`${SESSION}/a.txt`);
    expect(await fs.exists(`${SESSION}/a.txt`)).toBe(false);
  });

  it('passes the encoding through for binary files', async () => {
    await fs.write(`${SESSION}/p.jpg`, 'AAAA', 'base64');
    expect(mockFileSystem.writeFile).toHaveBeenCalledWith(`${ROOT}/${SESSION}/p.jpg`, 'AAAA', 'base64');
  });

  it('moves between session and trash', async () => {
    await fs.write(`${SESSION}/a.txt`, 'x', 'utf8');
    await fs.move(`${SESSION}/a.txt`, 'trash-0123abcd/a.txt');
    expect(mockFileSystem.mv).toHaveBeenCalledWith(`${ROOT}/${SESSION}/a.txt`, `${ROOT}/trash-0123abcd/a.txt`);
  });

  it('refuses a move that leaves the root', async () => {
    await expect(async () => fs.move(`${SESSION}/a.txt`, '../a.txt')).rejects.toThrow('invalidArchivePath');
    expect(mockFileSystem.mv).not.toHaveBeenCalled();
  });

  it('returns a lowercase SHA-256', async () => {
    expect(await fs.hash(`${SESSION}/a.txt`)).toBe('abcdef0123');
    expect(mockFileSystem.hash).toHaveBeenCalledWith(`${ROOT}/${SESSION}/a.txt`, 'SHA-256');
  });

  it('reports free space from the device', async () => {
    expect(await fs.freeBytes()).toBe(5_000_000);
  });
});

describe('usedBytes', () => {
  it('is zero for an empty archive and creates the root', async () => {
    expect(await fs.usedBytes()).toBe(0);
    expect(disk.has(ROOT)).toBe(true);
  });

  it('adds up files in nested folders', async () => {
    await fs.mkdir(SESSION);
    await fs.write(`${SESSION}/a.txt`, '12345', 'utf8');
    disk.set(`${ROOT}/${SESSION}/files`, { type: 'directory' });
    await fs.write(`${SESSION}/files/b.bin`, '1234567890', 'base64');
    await fs.mkdir('trash-0123abcd');
    await fs.write('trash-0123abcd/c.txt', '123', 'utf8');
    expect(await fs.usedBytes()).toBe(18);
  });

  it('flags names that are not allowed', async () => {
    await fs.mkdir(SESSION);
    disk.set(`${ROOT}/${SESSION}/bad name.txt`, { type: 'file', size: 1, data: 'x' });
    await expect(fs.usedBytes()).rejects.toThrow('archiveCorrupt');
  });

  it('flags entries that are neither files nor folders', async () => {
    await fs.mkdir(SESSION);
    disk.set(`${ROOT}/${SESSION}/link`, { type: 'other' });
    await expect(fs.usedBytes()).rejects.toThrow('archiveCorrupt');
  });
});

describe('index', () => {
  it('reads entries from the app store', () => {
    expect(index.read()).toEqual([{ id: 'one' }]);
  });

  it('replaces entries through the app store', async () => {
    const entries = [{ id: 'two' }] as any;
    await index.replace(entries);
    expect(mockState.replaceEvidenceArchiveEntries).toHaveBeenCalledWith(entries);
  });
});
