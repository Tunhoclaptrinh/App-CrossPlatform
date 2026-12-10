import type { ModelPackage } from './modelPackages';
import { getModelPackage, modelFileName } from './modelPackages';

export type ModelInstallError =
  | 'modelBusy'
  | 'consentRequired'
  | 'modelCancelled'
  | 'modelIncompatible'
  | 'modelCorrupt'
  | 'modelDownloadFailed';
export interface ModelArtifactPort {
  mkdir(): Promise<void>;
  exists(file: string): Promise<boolean>;
  size(file: string): Promise<number>;
  hash(file: string): Promise<string>;
  move(from: string, to: string): Promise<void>;
  remove(file: string): Promise<void>;
  uri(file: string): string;
  download(
    model: ModelPackage,
    file: string,
    signal: AbortSignal,
    progress: (received: number) => void,
  ): Promise<{ ok: boolean }>;
}
export interface ModelInstallGuard {
  /** Must measure fresh hardware and runtime readiness; no cached UI boolean. */
  check(model: ModelPackage): Promise<boolean>;
}

/** Only artifact ownership is persisted on disk; no routing or user preference state. */
export function createModelInstaller(
  files: ModelArtifactPort,
  guard: ModelInstallGuard,
) {
  let busy = false;
  const exclusive = async <T>(operation: () => Promise<T>): Promise<T> => {
    if (busy) throw new Error('modelBusy');
    busy = true;
    try {
      return await operation();
    } finally {
      busy = false;
    }
  };
  const verified = async (model: ModelPackage) => {
    const file = modelFileName(model);
    if (!(await files.exists(file))) return undefined;
    if (
      (await files.size(file)) !== model.bytes ||
      (await files.hash(file)).toLowerCase() !== model.sha256
    )
      throw new Error('modelCorrupt');
    return files.uri(file);
  };
  return {
    isBusy: () => busy,
    inspect: (id: string) => exclusive(() => verified(getModelPackage(id))),
    install: (
      id: string,
      options: {
        consent: boolean;
        signal: AbortSignal;
        onProgress?: (fraction: number) => void;
      },
    ) =>
      exclusive(async () => {
        const model = getModelPackage(id);
        if (!options.consent) throw new Error('consentRequired');
        const cancelled = () => {
          if (options.signal.aborted) throw new Error('modelCancelled');
        };
        cancelled();
        if (!(await guard.check(model))) throw new Error('modelIncompatible');
        cancelled();
        const existing = await verified(model);
        cancelled();
        if (existing) return existing;
        const target = modelFileName(model);
        const partial = `${target}.partial`;
        await files.mkdir();
        if (await files.exists(partial)) await files.remove(partial);
        try {
          const response = await files.download(
            model,
            partial,
            options.signal,
            received => {
              if (
                !options.signal.aborted &&
                Number.isFinite(received) &&
                received >= 0
              )
                options.onProgress?.(Math.min(received / model.bytes, 1));
            },
          );
          cancelled();
          if (!response.ok) throw new Error('modelDownloadFailed');
          if (
            (await files.size(partial)) !== model.bytes ||
            (await files.hash(partial)).toLowerCase() !== model.sha256
          )
            throw new Error('modelCorrupt');
          cancelled();
          // Disk pressure and runtime state may change during a large download.
          if (!(await guard.check(model))) throw new Error('modelIncompatible');
          cancelled();
          await files.move(partial, target);
          options.onProgress?.(1);
          return files.uri(target);
        } catch (error) {
          // Never remove an installed artifact or unrelated user file on failure.
          if (await files.exists(partial)) await files.remove(partial);
          if (options.signal.aborted) throw new Error('modelCancelled');
          throw error;
        }
      }),
    remove: (id: string) =>
      exclusive(async () => {
        const file = modelFileName(getModelPackage(id));
        if (await files.exists(file)) await files.remove(file);
      }),
  };
}
