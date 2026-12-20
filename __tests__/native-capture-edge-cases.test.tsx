import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { AppState } from 'react-native';
import i18n from '@/i18n';
import { useNativeCapture } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/useNativeCapture';
import {
  createNativeDictation,
  createNativePlayer,
  createNativeRecordingPort,
  pickNativeImage,
  removeOwnedMedia,
  requestCapturePermission,
} from '@/services/evesense/nativeMedia';
import { createRecordingSession } from '@/services/evesense/recordingSession';
import type { RecordingPort, RecordingProgress } from '@/services/evesense/recordingSession';
import { acquireMicrophone, microphoneOwner } from '@/screens/EveSenseHome/components/HandsFree/microphoneLease';
import type { CapturedFile } from '@/services/evesense/fileAttachments';

jest.mock('@/services/evesense/nativeMedia', () => ({
  requestCapturePermission: jest.fn(),
  createNativeRecordingPort: jest.fn(),
  createNativeDictation: jest.fn(),
  createNativePlayer: jest.fn(),
  pickNativeDocument: jest.fn(),
  pickNativeImage: jest.fn(),
  removeOwnedMedia: jest.fn(),
}));
jest.mock('@/services/evesense/recordingSession', () => {
  const actual = jest.requireActual('@/services/evesense/recordingSession');
  return { ...actual, createRecordingSession: jest.fn() };
});

const actualSession = jest.requireActual<typeof import('@/services/evesense/recordingSession')>(
  '@/services/evesense/recordingSession',
).createRecordingSession;

type DictationOptions = Parameters<typeof createNativeDictation>[0];
type Capture = ReturnType<typeof useNativeCapture>;

let capture: Capture;
const onImage = jest.fn();
const onText = jest.fn();
function Harness({ visible = true, draftId = 'draft' }: { visible?: boolean; draftId?: string }) {
  capture = useNativeCapture(visible, draftId, false, onImage, onText);
  return null;
}

let view: TestRenderer.ReactTestRenderer | undefined;
let listeners: Set<(state: string) => void>;
let port: RecordingPort & Record<keyof RecordingPort, jest.Mock>;
let progress: (value: RecordingProgress) => void;
let dictation: { start: jest.Mock; stop: jest.Mock; dispose: jest.Mock };
let dictationOptions: DictationOptions;
let player: { play: jest.Mock; dispose: jest.Mock };

const CLIP_PATH = '/cache/clip.m4a';
const clip: CapturedFile = {
  id: 'clip',
  name: 'clip.m4a',
  mimeType: 'audio/mp4',
  byteLength: 3,
  base64: 'AAAA',
  uri: `file://${CLIP_PATH}`,
  ownedCachePath: CLIP_PATH,
};
const file = (id: string): CapturedFile =>
  ({ id, name: `${id}.pdf`, mimeType: 'application/pdf', byteLength: 3, base64: 'AAAA', uri: `file:///${id}`, ownedCachePath: `/cache/${id}` });
const errorText = (key: string) => i18n.t(`evesense.nativeMedia.errors.${key}`);

/** Change the app state and tell every subscriber, like the OS does. */
const setAppState = (next: 'active' | 'background') => {
  AppState.currentState = next;
  for (const listener of [...listeners]) listener(next);
};
const flush = async () => {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
};
/** Starts an operation and hands back its pending promise (boxed so `await` does not unwrap it). */
const begin = async (work: () => Promise<void>) => {
  const box: { operation: Promise<void> } = { operation: Promise.resolve() };
  await act(async () => {
    box.operation = work();
    await flush();
  });
  return box;
};
const finish = async ({ operation }: { operation: Promise<void> }, before?: () => void) => {
  await act(async () => {
    before?.();
    await operation;
  });
};
const run = async (work: () => Promise<void>) => {
  await act(async () => {
    await work();
  });
};
const deferred = <T = void,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
};
const startRecording = async () => {
  await run(() => capture.toggleRecording());
  expect(capture.phase).toBe('recording');
};
const startDictation = async () => {
  await run(() => capture.toggleDictation());
};

beforeAll(async () => {
  await i18n.changeLanguage('en');
});

beforeEach(async () => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  listeners = new Set();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    listeners.add(listener as (state: string) => void);
    return { remove: () => listeners.delete(listener as (state: string) => void) } as never;
  });
  port = {
    requestPermission: jest.fn(async () => undefined),
    start: jest.fn(async (onProgress: (value: RecordingProgress) => void) => {
      progress = onProgress;
      return CLIP_PATH;
    }),
    stop: jest.fn(async () => CLIP_PATH),
    read: jest.fn(async () => clip),
    removeOwned: jest.fn(async () => undefined),
    release: jest.fn(async () => undefined),
  };
  jest.mocked(createRecordingSession).mockImplementation(actualSession);
  jest.mocked(createNativeRecordingPort).mockResolvedValue(port);
  jest.mocked(requestCapturePermission).mockResolvedValue(undefined);
  jest.mocked(removeOwnedMedia).mockResolvedValue(undefined);
  dictation = { start: jest.fn(async () => undefined), stop: jest.fn(), dispose: jest.fn() };
  jest.mocked(createNativeDictation).mockImplementation(async options => {
    dictationOptions = options;
    return dictation as never;
  });
  player = { play: jest.fn(async () => undefined), dispose: jest.fn(async () => undefined) };
  jest.mocked(createNativePlayer).mockResolvedValue(player as never);
  await act(async () => {
    view = TestRenderer.create(<Harness />);
  });
});

afterEach(async () => {
  await act(async () => {
    view?.unmount();
    await flush();
  });
  view = undefined;
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
  jest.restoreAllMocks();
  AppState.currentState = 'active';
  expect(microphoneOwner()).toBeUndefined();
});

describe('waiting for the app to come back after a permission prompt', () => {
  it('starts recording once the app returns to the foreground', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleRecording());
    expect(capture.phase).toBe('starting');
    await act(async () => setAppState('background'));
    // The background handler released the reservation.
    expect(microphoneOwner()).toBeUndefined();
    await act(async () => {
      grant.resolve();
      await flush();
    });
    // Still waiting for the foreground: no native recorder yet.
    expect(createNativeRecordingPort).not.toHaveBeenCalled();
    expect(listeners.size).toBe(2);
    await finish(operation, () => setAppState('active'));
    expect(port.start).toHaveBeenCalledTimes(1);
    expect(capture.phase).toBe('recording');
    expect(microphoneOwner()).toBe('recording');
    // The temporary foreground subscription was removed.
    expect(listeners.size).toBe(1);
  });

  it('gives up quietly when the app stays in the background for 1.5 s', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleRecording());
    await act(async () => setAppState('background'));
    await act(async () => {
      grant.resolve();
      await flush();
    });
    await act(async () => {
      jest.advanceTimersByTime(1499);
      await flush();
    });
    expect(listeners.size).toBe(2);
    await finish(operation, () => jest.advanceTimersByTime(1));
    expect(createNativeRecordingPort).not.toHaveBeenCalled();
    expect(capture.error).toBe('');
    expect(capture.phase).toBe('idle');
    expect(listeners.size).toBe(1);
    expect(microphoneOwner()).toBeUndefined();
  });

  it('releases the recording reservation itself when the background state arrives without an event', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleRecording());
    AppState.currentState = 'background';
    await act(async () => {
      grant.resolve();
      await flush();
    });
    expect(microphoneOwner()).toBe('recording');
    await finish(operation, () => jest.advanceTimersByTime(1500));
    expect(microphoneOwner()).toBeUndefined();
    expect(capture.phase).toBe('idle');
    expect(capture.error).toBe('');
  });

  it('a later event after the timeout does nothing', async () => {
    AppState.currentState = 'background';
    const operation = await begin(() => capture.toggleRecording());
    await finish(operation, () => jest.advanceTimersByTime(1500));
    await act(async () => setAppState('active'));
    expect(createNativeRecordingPort).not.toHaveBeenCalled();
    expect(capture.phase).toBe('idle');
  });

  it('reports a busy microphone when someone took it while recording permission was shown', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleRecording());
    await act(async () => setAppState('background'));
    const speaker = acquireMicrophone('speaker')!;
    try {
      await act(async () => {
        grant.resolve();
        await flush();
      });
      await finish(operation, () => setAppState('active'));
      expect(createNativeRecordingPort).not.toHaveBeenCalled();
      expect(capture.error).toBe(i18n.t('evesense.speaker.micBusy'));
      expect(speaker.current()).toBe(true);
    } finally {
      speaker.release();
    }
  });

  it('resumes dictation after the foreground returns and re-reserves the microphone', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleDictation());
    expect(microphoneOwner()).toBe('dictation');
    await act(async () => setAppState('background'));
    expect(microphoneOwner()).toBeUndefined();
    await act(async () => {
      grant.resolve();
      await flush();
    });
    await finish(operation, () => setAppState('active'));
    expect(microphoneOwner()).toBe('dictation');
    expect(dictation.start).toHaveBeenCalledTimes(1);
    expect(dictationOptions.locale).toBe('en-US');
    await act(async () => setAppState('background'));
  });

  it('cancels dictation quietly when the foreground never returns', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleDictation());
    await act(async () => setAppState('background'));
    await act(async () => {
      grant.resolve();
      await flush();
    });
    await finish(operation, () => jest.advanceTimersByTime(1500));
    expect(createNativeDictation).not.toHaveBeenCalled();
    expect(capture.dictating).toBe(false);
    expect(capture.error).toBe('');
    // The hook is free again for a new attempt.
    AppState.currentState = 'active';
    await startDictation();
    expect(dictation.start).toHaveBeenCalledTimes(1);
    act(() => dictationOptions.onError(new Error('noSpeechDetected')));
  });

  it('cancels dictation when the draft is hidden', async () => {
    await act(async () => view!.update(<Harness visible={false} />));
    await startDictation();
    expect(requestCapturePermission).toHaveBeenCalledWith('microphone');
    expect(createNativeDictation).not.toHaveBeenCalled();
    expect(capture.error).toBe('');
    expect(microphoneOwner()).toBeUndefined();
  });

  it('reports a busy microphone when dictation cannot get it back', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleDictation());
    await act(async () => setAppState('background'));
    const handsFree = acquireMicrophone('hands-free')!;
    try {
      await act(async () => {
        grant.resolve();
        await flush();
      });
      await finish(operation, () => setAppState('active'));
      expect(createNativeDictation).not.toHaveBeenCalled();
      expect(capture.dictating).toBe(false);
      expect(capture.error).toBe(i18n.t('evesense.speaker.micBusy'));
      expect(handsFree.current()).toBe(true);
    } finally {
      handsFree.release();
    }
  });
});

describe('stopping a recording', () => {
  it('a second tap attaches the clip and frees the microphone', async () => {
    await startRecording();
    act(() => progress({ durationMs: 2500 }));
    expect(capture.durationMs).toBe(2000);
    await run(() => capture.toggleRecording());
    expect(port.stop).toHaveBeenCalledTimes(1);
    expect(port.read).toHaveBeenCalledWith(CLIP_PATH, 2500);
    expect(capture.files).toEqual([clip]);
    expect(capture.phase).toBe('idle');
    expect(port.release).toHaveBeenCalledTimes(1);
    expect(port.removeOwned).not.toHaveBeenCalled();
    expect(microphoneOwner()).toBeUndefined();
  });

  it('stops automatically at one minute', async () => {
    await startRecording();
    await act(async () => {
      progress({ durationMs: 60000 });
      await flush();
    });
    expect(port.stop).toHaveBeenCalledTimes(1);
    expect(capture.files).toEqual([clip]);
    expect(capture.phase).toBe('idle');
  });

  it('throws away a clip whose path does not match and explains it', async () => {
    port.stop.mockResolvedValueOnce('/cache/other.m4a');
    await startRecording();
    await run(() => capture.toggleRecording());
    expect(port.removeOwned).toHaveBeenCalledWith(CLIP_PATH);
    expect(capture.files).toEqual([]);
    expect(capture.error).toBe(errorText('captureFailed'));
    expect(capture.phase).toBe('idle');
  });

  it('deletes a clip that finishes after the draft closed instead of attaching it', async () => {
    const stopped = deferred<CapturedFile>();
    let real!: ReturnType<typeof createRecordingSession>;
    jest.mocked(createRecordingSession).mockImplementationOnce((p, onState) => {
      real = actualSession(p, onState);
      return {
        get phase() {
          return real.phase;
        },
        start: () => real.start(),
        stop: () => stopped.promise,
        dispose: () => real.dispose(),
      };
    });
    await startRecording();
    const operation = await begin(() => capture.toggleRecording());
    await act(async () => view!.update(<Harness draftId="next" />));
    await finish(operation, () => stopped.resolve(clip));
    expect(removeOwnedMedia).toHaveBeenCalledWith(CLIP_PATH);
    expect(capture.files).toEqual([]);
    expect(capture.phase).toBe('idle');
  });
});

describe('recorder start edge cases', () => {
  it('releases a recorder port that arrives after the app went to the background', async () => {
    jest.mocked(createNativeRecordingPort).mockImplementationOnce(async () => {
      setAppState('background');
      return port;
    });
    await run(() => capture.toggleRecording());
    expect(port.release).toHaveBeenCalledTimes(1);
    expect(port.start).not.toHaveBeenCalled();
    expect(createRecordingSession).not.toHaveBeenCalled();
    expect(capture.phase).toBe('idle');
    expect(capture.error).toBe('');
  });

  it('releases the port when the app is inactive without an event yet', async () => {
    jest.mocked(createNativeRecordingPort).mockImplementationOnce(async () => {
      AppState.currentState = 'background';
      return port;
    });
    await run(() => capture.toggleRecording());
    expect(port.release).toHaveBeenCalledTimes(1);
    expect(port.start).not.toHaveBeenCalled();
    expect(microphoneOwner()).toBeUndefined();
  });

  it('shows a denied microphone permission and frees the reservation', async () => {
    jest.mocked(requestCapturePermission).mockRejectedValueOnce(new Error('microphoneDenied'));
    await run(() => capture.toggleRecording());
    expect(capture.error).toBe(errorText('microphoneDenied'));
    expect(capture.phase).toBe('idle');
    expect(createNativeRecordingPort).not.toHaveBeenCalled();
    expect(microphoneOwner()).toBeUndefined();
  });

  it('disposes the session when the native recorder fails to start', async () => {
    port.start.mockRejectedValueOnce(new Error('captureFailed'));
    await run(() => capture.toggleRecording());
    expect(port.release).toHaveBeenCalledTimes(1);
    expect(capture.error).toBe(errorText('captureFailed'));
    expect(capture.phase).toBe('idle');
    expect(microphoneOwner()).toBeUndefined();
  });

  it('cancels when the draft is hidden', async () => {
    await act(async () => view!.update(<Harness visible={false} />));
    await run(() => capture.toggleRecording());
    expect(requestCapturePermission).toHaveBeenCalledWith('microphone');
    expect(createNativeRecordingPort).not.toHaveBeenCalled();
    expect(capture.error).toBe('');
  });

  it('stops a playing clip before recording', async () => {
    act(() => {
      capture.addFiles([file('a')]);
    });
    await run(() => capture.play(capture.files[0]));
    expect(capture.playingId).toBe('a');
    await startRecording();
    expect(player.dispose).toHaveBeenCalledTimes(1);
    expect(capture.playingId).toBeUndefined();
  });

  it('ignores a record tap while dictating', async () => {
    await startDictation();
    await run(() => capture.toggleRecording());
    expect(createNativeRecordingPort).not.toHaveBeenCalled();
    act(() => dictationOptions.onError(new Error('noSpeechDetected')));
  });

  it('ignores dictation and playback while recording', async () => {
    act(() => {
      capture.addFiles([file('a')]);
    });
    await startRecording();
    await run(() => capture.toggleDictation());
    await run(() => capture.play(capture.files[0]));
    expect(createNativeDictation).not.toHaveBeenCalled();
    expect(createNativePlayer).not.toHaveBeenCalled();
  });

  it('ignores a record tap while a picker is open', async () => {
    const picked = deferred<undefined>();
    jest.mocked(pickNativeImage).mockReturnValueOnce(picked.promise as never);
    const picking = await begin(() => capture.select('camera'));
    await run(() => capture.toggleRecording());
    expect(requestCapturePermission).not.toHaveBeenCalled();
    await finish(picking, () => picked.resolve(undefined));
  });
});

describe('hold to record', () => {
  it('keeps a clip when the finger lifts while the recorder is still starting', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleRecording());
    await run(() => capture.releaseRecording(true));
    // Nothing is stopped yet: the request is remembered.
    expect(port.stop).not.toHaveBeenCalled();
    await finish(operation, () => grant.resolve());
    expect(port.start).toHaveBeenCalledTimes(1);
    expect(port.stop).toHaveBeenCalledTimes(1);
    expect(capture.files).toEqual([clip]);
    expect(capture.phase).toBe('idle');
    expect(port.release).toHaveBeenCalledTimes(1);
    expect(microphoneOwner()).toBeUndefined();
  });

  it('discards a clip when the finger slides away while starting', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleRecording());
    await run(() => capture.releaseRecording(false));
    await finish(operation, () => grant.resolve());
    expect(port.read).not.toHaveBeenCalled();
    expect(port.removeOwned).toHaveBeenCalledWith(CLIP_PATH);
    expect(capture.files).toEqual([]);
    expect(capture.phase).toBe('idle');
    expect(microphoneOwner()).toBeUndefined();
  });

  it('a later press does not inherit an old release request', async () => {
    const grant = deferred();
    jest.mocked(requestCapturePermission).mockReturnValueOnce(grant.promise);
    const operation = await begin(() => capture.toggleRecording());
    await run(() => capture.releaseRecording(false));
    await finish(operation, () => grant.resolve());
    await startRecording();
    expect(port.stop).toHaveBeenCalledTimes(1);
    await run(() => capture.releaseRecording(true));
    expect(capture.files).toEqual([clip]);
  });

  it('lifting the finger while recording attaches the clip', async () => {
    await startRecording();
    await run(() => capture.releaseRecording(true));
    expect(capture.files).toEqual([clip]);
    expect(capture.phase).toBe('idle');
  });

  it('reports a failed release when discarding', async () => {
    port.release.mockRejectedValueOnce(new Error('releaseFailed'));
    await startRecording();
    await run(() => capture.releaseRecording(false));
    expect(port.removeOwned).toHaveBeenCalledWith(CLIP_PATH);
    expect(capture.error).toBe(errorText('captureFailed'));
    expect(capture.phase).toBe('idle');
    expect(microphoneOwner()).toBeUndefined();
  });
});

describe('dictation edge cases', () => {
  it('isCurrent follows the microphone reservation', async () => {
    await startDictation();
    expect(dictationOptions.isCurrent()).toBe(true);
    act(() => dictationOptions.onStop());
    expect(dictationOptions.isCurrent()).toBe(true);
    act(() => {
      jest.advanceTimersByTime(1200);
    });
    expect(dictationOptions.isCurrent()).toBe(false);
  });

  it('isCurrent turns false when the app goes to the background', async () => {
    await startDictation();
    await act(async () => setAppState('background'));
    expect(dictationOptions.isCurrent()).toBe(false);
  });

  it('disposes a recogniser that arrives after the app went to the background', async () => {
    jest.mocked(createNativeDictation).mockImplementationOnce(async options => {
      dictationOptions = options;
      setAppState('background');
      return dictation as never;
    });
    await startDictation();
    expect(dictation.dispose).toHaveBeenCalledTimes(1);
    expect(dictation.start).not.toHaveBeenCalled();
    expect(capture.dictating).toBe(false);
    expect(capture.error).toBe('');
    expect(microphoneOwner()).toBeUndefined();
  });

  it('disposes a recogniser when the app is inactive without an event', async () => {
    jest.mocked(createNativeDictation).mockImplementationOnce(async options => {
      dictationOptions = options;
      AppState.currentState = 'background';
      return dictation as never;
    });
    await startDictation();
    expect(dictation.dispose).toHaveBeenCalledTimes(1);
    expect(dictation.start).not.toHaveBeenCalled();
    expect(microphoneOwner()).toBeUndefined();
    // Stops quietly instead of staying busy until an AppState event.
    expect(capture.dictating).toBe(false);
    expect(capture.audioBusy).toBe(false);
    expect(capture.error).toBeFalsy();
  });

  it('ignores recogniser callbacks once the microphone was released', async () => {
    await startDictation();
    act(() => dictationOptions.onStop());
    act(() => {
      jest.advanceTimersByTime(1200);
    });
    act(() => {
      dictationOptions.onReady();
      dictationOptions.onText('late');
      dictationOptions.onError(new Error('speechUnavailable'));
    });
    expect(onText).not.toHaveBeenCalled();
    expect(capture.error).toBe('');
    expect(capture.dictating).toBe(false);
  });

  it('a second onStop restarts the final-text wait', async () => {
    await startDictation();
    act(() => dictationOptions.onStop());
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    act(() => dictationOptions.onStop());
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(microphoneOwner()).toBe('dictation');
    act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(microphoneOwner()).toBeUndefined();
  });

  it('passes text while still listening without freeing the microphone', async () => {
    await startDictation();
    act(() => dictationOptions.onText('partial'));
    expect(onText).toHaveBeenCalledWith('partial');
    expect(microphoneOwner()).toBe('dictation');
    expect(dictation.dispose).not.toHaveBeenCalled();
    act(() => dictationOptions.onError(new Error('speechUnavailable')));
    expect(capture.error).toBe(errorText('speechUnavailable'));
  });
});

describe('playback edge cases', () => {
  it('disposes a player whose clip starts after the app went to the background', async () => {
    act(() => {
      capture.addFiles([file('a')]);
    });
    player.play.mockImplementationOnce(async () => {
      setAppState('background');
    });
    await run(() => capture.play(capture.files[0]));
    expect(player.play).toHaveBeenCalledWith('file:///a');
    expect(player.dispose).toHaveBeenCalledTimes(2);
    expect(capture.playingId).toBeUndefined();
  });

  it('ignores remove while another action is pending', async () => {
    act(() => {
      capture.addFiles([file('a')]);
    });
    const picked = deferred<undefined>();
    jest.mocked(pickNativeImage).mockReturnValueOnce(picked.promise as never);
    const picking = await begin(() => capture.select('photos'));
    await run(() => capture.remove(capture.files[0]));
    expect(capture.files.map(item => item.id)).toEqual(['a']);
    await finish(picking, () => picked.resolve(undefined));
  });
});

describe('cleanup when the sheet goes away', () => {
  it('still deletes attached files when stopping audio fails', async () => {
    act(() => {
      capture.addFiles([file('a')]);
    });
    port.release.mockRejectedValueOnce(new Error('releaseFailed'));
    await startRecording();
    await act(async () => {
      view!.unmount();
      await flush();
    });
    view = undefined;
    expect(port.removeOwned).toHaveBeenCalledWith(CLIP_PATH);
    expect(removeOwnedMedia).toHaveBeenCalledWith('/cache/a');
    expect(microphoneOwner()).toBeUndefined();
  });

  it('swallows a failed file deletion on close', async () => {
    jest.mocked(removeOwnedMedia).mockRejectedValue(new Error('fileRemoveFailed'));
    act(() => {
      capture.addFiles([file('a'), file('b')]);
    });
    await act(async () => {
      view!.update(<Harness draftId="other" />);
      await flush();
    });
    expect(removeOwnedMedia).toHaveBeenCalledWith('/cache/a');
    expect(removeOwnedMedia).toHaveBeenCalledWith('/cache/b');
    expect(capture.files).toEqual([]);
    expect(capture.error).toBe('');
  });
});
