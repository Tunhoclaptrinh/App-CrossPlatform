import type { ModelArtifactPort } from './modelInstaller';

/** App-private model folder (DocumentDir/models). Nothing outside it is touched. */
function fileAccess() {
  return require('react-native-file-access') as typeof import('react-native-file-access');
}

const root = () => `${fileAccess().Dirs.DocumentDir}/models`;
const path = (file: string) => `${root()}/${file}`;

/** Real file operations for `createModelInstaller` via react-native-file-access. */
export const modelFilePort: ModelArtifactPort = {
  mkdir: async () => {
    const { FileSystem } = fileAccess();
    if (!(await FileSystem.exists(root()))) await FileSystem.mkdir(root());
  },
  exists: file => fileAccess().FileSystem.exists(path(file)),
  size: async file => (await fileAccess().FileSystem.stat(path(file))).size,
  hash: file => fileAccess().FileSystem.hash(path(file), 'SHA-256'),
  move: (from, to) => fileAccess().FileSystem.mv(path(from), path(to)),
  remove: file => fileAccess().FileSystem.unlink(path(file)),
  uri: file => path(file),
  download: (model, file, signal, progress) =>
    new Promise((resolve, reject) => {
      const managed = fileAccess().FileSystem.fetchManaged(
        model.url,
        { path: path(file) },
        bytesRead => progress(bytesRead),
      );
      const abort = () => {
        managed.cancel().catch(() => undefined);
      };
      if (signal.aborted) abort();
      signal.addEventListener('abort', abort);
      managed.result
        .then(result => resolve({ ok: result.ok }))
        .catch(reject)
        .finally(() => signal.removeEventListener('abort', abort));
    }),
};
