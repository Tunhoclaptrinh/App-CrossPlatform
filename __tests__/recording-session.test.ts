import { createRecordingSession } from '@/services/device/media/recordingSession';
import type {
  RecordingPort,
  RecordingProgress,
} from '@/services/device/media/recordingSession';

function setup() {
  let progress: (value: RecordingProgress) => void = () => undefined;
  const file = {
    id: 'audio',
    name: 'audio.m4a',
    uri: '/cache/audio.m4a',
    mimeType: 'audio/mp4' as const,
    byteLength: 3,
    base64: 'YWJj',
  };
  const port = {
    requestPermission: jest.fn(async (): Promise<void> => undefined),
    start: jest.fn(async (callback: (value: RecordingProgress) => void) => {
      progress = callback;
      return file.uri;
    }),
    stop: jest.fn(async () => file.uri),
    read: jest.fn(async () => file),
    removeOwned: jest.fn(async () => undefined),
    release: jest.fn(async () => undefined),
  } satisfies RecordingPort;
  const states = jest.fn();
  return {
    port,
    file,
    states,
    session: createRecordingSession(port, states),
    progress: (value: RecordingProgress) => progress(value),
  };
}

test('records once on duplicate starts/stops and transfers the resulting file to the draft', async () => {
  const { session, port, file, progress } = setup();
  await Promise.all([session.start(), session.start()]);
  progress({ durationMs: 1200, metering: -12 });
  const files = await Promise.all([session.stop(), session.stop()]);
  expect(port.start).toHaveBeenCalledTimes(1);
  expect(port.stop).toHaveBeenCalledTimes(1);
  expect(port.read).toHaveBeenCalledWith(file.uri, 1200);
  expect(files).toEqual([file, file]);
  await session.dispose();
  expect(port.removeOwned).not.toHaveBeenCalled();
});

test('does not activate a microphone after permission returns to a closed screen', async () => {
  const { session, port } = setup();
  let grant: () => void = () => undefined;
  port.requestPermission.mockImplementation(
    () =>
      new Promise<void>(resolve => {
        grant = resolve;
      }),
  );
  const started = session.start();
  await Promise.resolve();
  const closed = session.dispose();
  grant();
  await expect(started).rejects.toThrow('captureCancelled');
  await closed;
  expect(port.start).not.toHaveBeenCalled();
  expect(port.release).toHaveBeenCalledTimes(1);
});

test('stops and removes an unfinished recording on close and ignores late progress', async () => {
  const { session, port, progress, states, file } = setup();
  await session.start();
  await session.dispose();
  const count = states.mock.calls.length;
  progress({ durationMs: 9000 });
  expect(states).toHaveBeenCalledTimes(count);
  expect(port.stop).toHaveBeenCalledTimes(1);
  expect(port.removeOwned).toHaveBeenCalledWith(file.uri);
  expect(session.phase).toBe('disposed');
});

test('denied permission never starts hardware', async () => {
  const { session, port } = setup();
  port.requestPermission.mockRejectedValueOnce(new Error('microphoneDenied'));
  await expect(session.start()).rejects.toThrow('microphoneDenied');
  expect(port.start).not.toHaveBeenCalled();
  expect(session.phase).toBe('idle');
  await session.dispose();
});

test('failed file loading cleans only the owned recorder output', async () => {
  const { session, port, file } = setup();
  port.read.mockRejectedValueOnce(new Error('cannotReadFile'));
  await session.start();
  await expect(session.stop()).rejects.toThrow('cannotReadFile');
  expect(port.removeOwned).toHaveBeenCalledWith(file.uri);
  await session.dispose();
  expect(port.stop).toHaveBeenCalledTimes(1);
});
