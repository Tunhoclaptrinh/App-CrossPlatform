import { createModelInstaller } from '@/services/ai/onDevice/modelInstaller';
import type { ModelArtifactPort } from '@/services/ai/onDevice/modelInstaller';
import {
  getModelPackage,
  modelFileName,
  MODEL_PACKAGES,
} from '@/services/ai/onDevice/modelPackages';

const model = getModelPackage('qwen3-0.6b-q8');
const target = modelFileName(model);
function fixture() {
  const disk = new Map<string, { size: number; hash: string }>();
  const files: ModelArtifactPort = {
    mkdir: jest.fn(async () => {}),
    exists: jest.fn(async file => disk.has(file)),
    size: jest.fn(async file => disk.get(file)!.size),
    hash: jest.fn(async file => disk.get(file)!.hash),
    move: jest.fn(async (from, to) => {
      disk.set(to, disk.get(from)!);
      disk.delete(from);
    }),
    remove: jest.fn(async file => {
      disk.delete(file);
    }),
    uri: file => `file:///private/models/${file}`,
    download: jest.fn(async (pkg, file, _signal, progress) => {
      disk.set(file, { size: pkg.bytes, hash: pkg.sha256 });
      progress(pkg.bytes);
      return { ok: true };
    }),
  };
  const guard = { check: jest.fn(async () => true) };
  return { disk, files, guard, installer: createModelInstaller(files, guard) };
}
const options = () => ({ consent: true, signal: new AbortController().signal });

test('packages pin immutable revision, exact size and hash without arbitrary URLs', () => {
  for (const pkg of MODEL_PACKAGES) {
    expect(pkg.revision).toMatch(/^[a-f0-9]{40}$/);
    expect(pkg.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(pkg.url).toContain(`/resolve/${pkg.revision}/`);
    expect(pkg.bytes).toBeGreaterThan(0);
    expect(pkg.url.startsWith('https://huggingface.co/')).toBe(true);
  }
  expect(() => getModelPackage('../../elsewhere')).toThrow('unknownModel');
});
test('requires explicit consent and fresh hardware/runtime authorization before touching disk or network', async () => {
  const { files, guard, installer } = fixture();
  await expect(
    installer.install(model.id, { ...options(), consent: false }),
  ).rejects.toThrow('consentRequired');
  expect(guard.check).not.toHaveBeenCalled();
  guard.check.mockResolvedValue(false);
  await expect(installer.install(model.id, options())).rejects.toThrow(
    'modelIncompatible',
  );
  expect(files.mkdir).not.toHaveBeenCalled();
  expect(files.download).not.toHaveBeenCalled();
});
test('verified download commits by rename and can be discovered without redownloading', async () => {
  const { files, guard, installer, disk } = fixture();
  const uri = await installer.install(model.id, options());
  expect(uri).toContain(target);
  expect(files.move).toHaveBeenCalledWith(`${target}.partial`, target);
  expect(disk.has(`${target}.partial`)).toBe(false);
  expect(guard.check).toHaveBeenCalledTimes(2);
  expect(await installer.inspect(model.id)).toBe(uri);
  expect(await installer.install(model.id, options())).toBe(uri);
  expect(files.download).toHaveBeenCalledTimes(1);
});
test.each(['hash', 'size'])(
  'invalid %s never installs and cleans only its partial file',
  async kind => {
    const { files, disk, installer } = fixture();
    disk.set('unrelated', { size: 1, hash: 'unchanged' });
    if (kind === 'hash') files.hash = jest.fn(async () => 'f'.repeat(64));
    else files.size = jest.fn(async () => model.bytes - 1);
    await expect(installer.install(model.id, options())).rejects.toThrow(
      'modelCorrupt',
    );
    expect(disk.has(target)).toBe(false);
    expect(disk.has('unrelated')).toBe(true);
    expect(files.move).not.toHaveBeenCalled();
  },
);
test('HTTP failure cleans partial data and leaves the installer reusable', async () => {
  const { files, disk, installer } = fixture();
  jest.mocked(files.download).mockResolvedValueOnce({ ok: false });
  await expect(installer.install(model.id, options())).rejects.toThrow(
    'modelDownloadFailed',
  );
  expect(disk.has(target)).toBe(false);
  expect(installer.isBusy()).toBe(false);
  await expect(installer.install(model.id, options())).resolves.toContain(
    target,
  );
});
test('pre-cancelled operation never invokes the guard or downloads', async () => {
  const { files, guard, installer } = fixture();
  const abort = new AbortController();
  abort.abort();
  await expect(
    installer.install(model.id, { consent: true, signal: abort.signal }),
  ).rejects.toThrow('modelCancelled');
  expect(files.download).not.toHaveBeenCalled();
  expect(guard.check).not.toHaveBeenCalled();
});
test('cancellation during transfer waits for transfer termination and removes partial bytes', async () => {
  const { files, disk, installer } = fixture();
  const abort = new AbortController();
  files.download = jest.fn(async (_pkg, file) => {
    disk.set(file, { size: 1024, hash: 'partial' });
    abort.abort();
    throw new Error('cancelled transport');
  });
  await expect(
    installer.install(model.id, { consent: true, signal: abort.signal }),
  ).rejects.toThrow('modelCancelled');
  expect(disk.size).toBe(0);
  expect(installer.isBusy()).toBe(false);
});
test('resource loss during transfer blocks commit after successful checksum verification', async () => {
  const { guard, files, installer, disk } = fixture();
  guard.check.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  await expect(installer.install(model.id, options())).rejects.toThrow(
    'modelIncompatible',
  );
  expect(files.move).not.toHaveBeenCalled();
  expect(disk.size).toBe(0);
});
test('existing corrupt artifact is preserved for explicit removal rather than silently overwritten', async () => {
  const { disk, files, installer } = fixture();
  disk.set(target, { size: model.bytes, hash: 'bad' });
  await expect(installer.install(model.id, options())).rejects.toThrow(
    'modelCorrupt',
  );
  expect(disk.has(target)).toBe(true);
  expect(files.download).not.toHaveBeenCalled();
  await installer.remove(model.id);
  expect(disk.has(target)).toBe(false);
});
test('concurrent remove/install is rejected while an operation owns the files', async () => {
  const { guard, installer } = fixture();
  let release!: (value: boolean) => void;
  guard.check.mockImplementationOnce(
    () =>
      new Promise<boolean>(resolve => {
        release = resolve;
      }),
  );
  const pending = installer.install(model.id, options());
  await expect(installer.remove(model.id)).rejects.toThrow('modelBusy');
  release(true);
  await pending;
});
