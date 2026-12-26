import type { CapturedFile } from './fileAttachments';

export type RecordingPhase =
  | 'idle'
  | 'starting'
  | 'recording'
  | 'stopping'
  | 'disposed';
export interface RecordingProgress {
  durationMs: number;
  metering?: number;
}
export interface RecordingPort {
  requestPermission(): Promise<void>;
  start(onProgress: (value: RecordingProgress) => void): Promise<string>;
  stop(): Promise<string>;
  read(path: string, durationMs: number): Promise<CapturedFile>;
  removeOwned(path: string): Promise<void>;
  release(): Promise<void>;
}

/** Owns one foreground recorder. Closing while permission/start is pending cannot start unattended audio. */
export function createRecordingSession(
  port: RecordingPort,
  onState: (phase: RecordingPhase, progress: RecordingProgress) => void,
) {
  let phase: RecordingPhase = 'idle';
  let disposed = false;
  let activePath: string | undefined;
  let progress: RecordingProgress = { durationMs: 0 };
  let tail: Promise<unknown> = Promise.resolve();
  let startOperation: Promise<void> | undefined;
  let stopOperation: Promise<CapturedFile> | undefined;
  let disposal: Promise<void> | undefined;
  const publish = (next: RecordingPhase) => {
    phase = next;
    if (!disposed) onState(phase, progress);
  };
  const serialize = <T>(operation: () => Promise<T>): Promise<T> => {
    const next = tail.then(operation);
    tail = next.catch(() => undefined);
    return next;
  };
  return {
    get phase() {
      return phase;
    },
    start(): Promise<void> {
      if (disposed) return Promise.reject(new Error('captureCancelled'));
      if (startOperation) return startOperation;
      if (phase === 'recording') return Promise.resolve();
      if (stopOperation) return Promise.reject(new Error('captureBusy'));
      progress = { durationMs: 0 };
      publish('starting');
      startOperation = serialize(async () => {
        try {
          await port.requestPermission();
          if (disposed) throw new Error('captureCancelled');
          activePath = await port.start(value => {
            if (disposed || phase !== 'recording') return;
            if (
              !Number.isFinite(value.durationMs) ||
              value.durationMs < progress.durationMs
            )
              return;
            progress = value;
            publish('recording');
          });
          if (disposed) return;
          publish('recording');
        } catch (error) {
          publish('idle');
          throw error;
        }
      }).finally(() => {
        startOperation = undefined;
      });
      return startOperation;
    },
    stop(): Promise<CapturedFile> {
      if (disposed) return Promise.reject(new Error('captureCancelled'));
      if (stopOperation) return stopOperation;
      stopOperation = serialize(async () => {
        if (!activePath || disposed) throw new Error('captureCancelled');
        publish('stopping');
        const path = activePath;
        try {
          const stoppedPath = await port.stop();
          // The port must return the same private file it was asked to record.
          if (stoppedPath !== path) throw new Error('invalidRecordingPath');
          if (disposed) throw new Error('captureCancelled');
          const file = await port.read(path, progress.durationMs);
          if (disposed) throw new Error('captureCancelled');
          activePath = undefined; // Ownership transfers to the caller's draft.
          return file;
        } catch (error) {
          await port.removeOwned(path);
          activePath = undefined;
          throw error;
        } finally {
          publish('idle');
        }
      }).finally(() => {
        stopOperation = undefined;
      });
      return stopOperation;
    },
    dispose(): Promise<void> {
      if (disposal) return disposal;
      disposed = true;
      disposal = serialize(async () => {
        try {
          if (activePath) {
            const path = activePath;
            try {
              await port.stop();
            } finally {
              await port.removeOwned(path);
              activePath = undefined;
            }
          }
        } finally {
          phase = 'disposed';
          await port.release();
        }
      });
      return disposal;
    },
  };
}
