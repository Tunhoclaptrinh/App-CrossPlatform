import { createEvidenceArchive } from './evidenceArchive';
import type { ArchiveFilePort } from './evidenceArchive';

const native = () =>
  require('react-native-file-access') as typeof import('react-native-file-access');
const root = () => `${native().Dirs.DocumentDir}/EveSense/archives`;
function path(relative: string) {
  if (
    !/^(session|trash)-[a-f0-9-]{8,64}(\/[A-Za-z0-9._-]+)*$/.test(relative) ||
    relative.split('/').some(p => p === '.' || p === '..')
  )
    throw new Error('invalidArchivePath');
  return `${root()}/${relative}`;
}
async function ensureRoot() {
  const { FileSystem, Dirs } = native();
  for (const folder of [`${Dirs.DocumentDir}/EveSense`, root()])
    if (!(await FileSystem.exists(folder))) await FileSystem.mkdir(folder);
}
const files: ArchiveFilePort = {
  mkdir: async relative => {
    await ensureRoot();
    if (!(await native().FileSystem.exists(path(relative))))
      await native().FileSystem.mkdir(path(relative));
  },
  exists: relative => native().FileSystem.exists(path(relative)),
  write: (relative, value, encoding) =>
    native().FileSystem.writeFile(path(relative), value, encoding),
  read: relative => native().FileSystem.readFile(path(relative), 'utf8'),
  move: (from, to) => native().FileSystem.mv(path(from), path(to)),
  remove: relative => native().FileSystem.unlink(path(relative)),
  size: async relative => (await native().FileSystem.stat(path(relative))).size,
  hash: async relative =>
    (await native().FileSystem.hash(path(relative), 'SHA-256')).toLowerCase(),
  uri: relative => `file://${path(relative)}`,
  freeBytes: async () => (await native().FileSystem.df()).internal_free,
  usedBytes: async () => {
    await ensureRoot();
    const fs = native().FileSystem;
    const scan = async (folder: string): Promise<number> => {
      let bytes = 0;
      for (const name of await fs.ls(folder)) {
        if (!/^[A-Za-z0-9._-]+$/.test(name) || name === '.' || name === '..')
          throw new Error('archiveCorrupt');
        const file = `${folder}/${name}`;
        const stat = await fs.stat(file);
        if (stat.type === 'directory') bytes += await scan(file);
        else if (stat.type === 'file') bytes += stat.size;
        else throw new Error('archiveCorrupt');
      }
      return bytes;
    };
    return scan(root());
  },
};
// Deferred access avoids store -> dispatcher -> archive -> store initialization cycles.
const store = () =>
  (
    require('@/hooks/useAppStore') as typeof import('@/hooks/useAppStore')
  ).useAppStore.getState();
export const evidenceArchive = createEvidenceArchive(files, {
  read: () => store().evidenceArchiveEntries,
  replace: entries => store().replaceEvidenceArchiveEntries(entries),
});
