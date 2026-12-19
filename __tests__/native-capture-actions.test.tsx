import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { AppState } from 'react-native';
import { useNativeCapture } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/useNativeCapture';
import {
  createNativeDictation,
  createNativePlayer,
  pickNativeDocument,
  pickNativeImage,
  removeOwnedMedia,
  requestCapturePermission,
} from '@/services/evesense/nativeMedia';
import { acquireMicrophone } from '@/screens/EveSenseHome/components/HandsFree/microphoneLease';
import type { CapturedFile } from '@/services/evesense/fileAttachments';

jest.mock('@/services/evesense/nativeMedia', () => ({
  requestCapturePermission: jest.fn(),
  createNativeRecordingPort: jest.fn(),
  createNativeDictation: jest.fn(),
  createNativePlayer: jest.fn(),
  pickNativeDocument: jest.fn(),
  pickNativeImage: jest.fn(),
  removeOwnedMedia: jest.fn(async () => undefined),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: mockLanguage },
    t: (key: string, options?: { defaultValue?: string }) => (key.endsWith('.unknownThing') ? options?.defaultValue ?? key : key),
  }),
}));
let mockLanguage = 'vi';

type DictationOptions = Parameters<typeof createNativeDictation>[0];
let capture: ReturnType<typeof useNativeCapture>;
const onImage = jest.fn();
const onText = jest.fn();
function Harness({ visible, draftId = 'draft', offline = false }: { visible: boolean; draftId?: string; offline?: boolean }) {
  capture = useNativeCapture(visible, draftId, offline, onImage, onText);
  return null;
}
let view: TestRenderer.ReactTestRenderer;
let listeners: Set<(state: string) => void>;
const setAppState = (next: 'active' | 'background') => {
  AppState.currentState = next;
  for (const listener of [...listeners]) listener(next);
};
const file = (id: string, extra: Partial<CapturedFile> = {}): CapturedFile =>
  ({ id, name: `${id}.pdf`, mimeType: 'application/pdf', size: 10, base64: 'AAAA', uri: `file:///${id}`, ownedCachePath: `/cache/${id}`, ...extra }) as CapturedFile;

let dictation: { start: jest.Mock; stop: jest.Mock; dispose: jest.Mock };
let dictationOptions: DictationOptions;
let player: { play: jest.Mock; dispose: jest.Mock };
let playerEnded: () => void;

beforeEach(async () => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockLanguage = 'vi';
  listeners = new Set();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    listeners.add(listener as (state: string) => void);
    return { remove: () => listeners.delete(listener as (state: string) => void) } as never;
  });
  jest.mocked(requestCapturePermission).mockResolvedValue(undefined);
  dictation = { start: jest.fn(async () => undefined), stop: jest.fn(), dispose: jest.fn() };
  jest.mocked(createNativeDictation).mockImplementation(async options => {
    dictationOptions = options;
    return dictation as never;
  });
  player = { play: jest.fn(async () => undefined), dispose: jest.fn(async () => undefined) };
  jest.mocked(createNativePlayer).mockImplementation(async onEnded => {
    playerEnded = onEnded;
    return player as never;
  });
  await act(async () => {
    view = TestRenderer.create(<Harness visible />);
  });
});
afterEach(async () => {
  await act(async () => view.unmount());
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const run = async (work: () => Promise<unknown>) => {
  await act(async () => {
    await work();
  });
};

describe('picking', () => {
  it('hands a camera photo to the draft', async () => {
    const image = { uri: 'file:///photo.jpg' };
    jest.mocked(pickNativeImage).mockResolvedValue(image as never);
    await run(() => capture.select('camera'));
    expect(pickNativeImage).toHaveBeenCalledWith('camera', expect.any(Function));
    expect(onImage).toHaveBeenCalledWith(image);
    expect(capture.picking).toBe(false);
  });

  it('does nothing when the photo picker is cancelled', async () => {
    jest.mocked(pickNativeImage).mockResolvedValue(undefined as never);
    await run(() => capture.select('photos'));
    expect(onImage).not.toHaveBeenCalled();
  });

  it('shows the picker as busy and ignores a second tap', async () => {
    let finish!: (value: unknown) => void;
    jest.mocked(pickNativeImage).mockReturnValue(new Promise(resolve => (finish = resolve)) as never);
    let first!: Promise<void>;
    act(() => {
      first = capture.select('photos');
    });
    expect(capture.picking).toBe(true);
    await run(() => capture.select('camera'));
    expect(pickNativeImage).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish(undefined);
      await first;
    });
    expect(capture.picking).toBe(false);
  });

  it('attaches a document', async () => {
    jest.mocked(pickNativeDocument).mockResolvedValue(file('doc'));
    await run(() => capture.select('document'));
    expect(capture.files.map(item => item.id)).toEqual(['doc']);
  });

  it('stops at three files', async () => {
    act(() => {
      capture.addFiles([file('a'), file('b'), file('c')]);
    });
    await run(() => capture.select('document'));
    expect(pickNativeDocument).not.toHaveBeenCalled();
    expect(capture.error).toBe('evesense.nativeMedia.errors.tooManyFiles');
  });

  it('drops a document that arrives after the draft closed', async () => {
    let finish!: (value: CapturedFile) => void;
    jest.mocked(pickNativeDocument).mockReturnValue(new Promise(resolve => (finish = resolve)));
    let pending!: Promise<void>;
    act(() => {
      pending = capture.select('document');
    });
    await act(async () => view.update(<Harness visible draftId="next" />));
    await act(async () => {
      finish(file('late'));
      await pending;
    });
    expect(capture.files).toEqual([]);
    expect(removeOwnedMedia).toHaveBeenCalledWith('/cache/late');
  });

  it('explains a picker error', async () => {
    jest.mocked(pickNativeImage).mockRejectedValue(new Error('permissionDenied'));
    await run(() => capture.select('camera'));
    expect(capture.error).toBe('evesense.nativeMedia.errors.permissionDenied');
  });

  it('stays quiet when the user cancels', async () => {
    jest.mocked(pickNativeImage).mockRejectedValue(new Error('captureCancelled'));
    await run(() => capture.select('camera'));
    expect(capture.error).toBe('');
  });

  it('uses a generic message for a non-error', async () => {
    jest.mocked(pickNativeDocument).mockRejectedValue('weird');
    await run(() => capture.select('document'));
    expect(capture.error).toBe('evesense.nativeMedia.errors.captureFailed');
  });
});

describe('addFiles', () => {
  it('keeps what fits and throws away the rest', () => {
    let left = 0;
    act(() => {
      left = capture.addFiles([file('a'), file('b')]);
    });
    expect(left).toBe(0);
    act(() => {
      left = capture.addFiles([file('c'), file('d'), file('e')]);
    });
    expect(left).toBe(2);
    expect(capture.files.map(item => item.id)).toEqual(['a', 'b', 'c']);
    expect(removeOwnedMedia).toHaveBeenCalledWith('/cache/d');
    expect(removeOwnedMedia).toHaveBeenCalledWith('/cache/e');
  });

  it('cleans up owned files when the draft changes', async () => {
    act(() => {
      capture.addFiles([file('a')]);
    });
    await act(async () => view.update(<Harness visible draftId="other" />));
    expect(capture.files).toEqual([]);
    expect(removeOwnedMedia).toHaveBeenCalledWith('/cache/a');
  });
});

describe('removing a file', () => {
  it('drops it from the list and deletes the copy', async () => {
    act(() => {
      capture.addFiles([file('a'), file('b')]);
    });
    await run(() => capture.remove(capture.files[0]));
    expect(capture.files.map(item => item.id)).toEqual(['b']);
    expect(removeOwnedMedia).toHaveBeenCalledWith('/cache/a');
  });

  it('stops playback of the removed clip', async () => {
    act(() => {
      capture.addFiles([file('a')]);
    });
    await run(() => capture.play(capture.files[0]));
    expect(capture.playingId).toBe('a');
    await run(() => capture.remove(capture.files[0]));
    expect(player.dispose).toHaveBeenCalled();
    expect(capture.playingId).toBeUndefined();
  });

  it('reports a failed delete', async () => {
    jest.mocked(removeOwnedMedia).mockRejectedValueOnce(new Error('fileRemoveFailed'));
    act(() => {
      capture.addFiles([file('a')]);
    });
    await run(() => capture.remove(capture.files[0]));
    expect(capture.error).toBe('evesense.nativeMedia.errors.fileRemoveFailed');
  });
});

describe('playback', () => {
  beforeEach(() => {
    act(() => {
      capture.addFiles([file('a'), file('b')]);
    });
  });

  it('plays a clip and clears the state when it ends', async () => {
    await run(() => capture.play(capture.files[0]));
    expect(player.play).toHaveBeenCalledWith('file:///a');
    expect(capture.playingId).toBe('a');
    act(() => playerEnded());
    expect(capture.playingId).toBeUndefined();
  });

  it('stops when the same clip is tapped again', async () => {
    await run(() => capture.play(capture.files[0]));
    await run(() => capture.play(capture.files[0]));
    expect(capture.playingId).toBeUndefined();
    expect(createNativePlayer).toHaveBeenCalledTimes(1);
  });

  it('switches to another clip', async () => {
    await run(() => capture.play(capture.files[0]));
    await run(() => capture.play(capture.files[1]));
    expect(player.dispose).toHaveBeenCalledTimes(1);
    expect(capture.playingId).toBe('b');
  });

  it('reports a playback error', async () => {
    player.play.mockRejectedValueOnce(new Error('playbackFailed'));
    await run(() => capture.play(capture.files[0]));
    expect(capture.playingId).toBeUndefined();
    expect(capture.error).toBe('evesense.nativeMedia.errors.playbackFailed');
  });

  it('does not start while the app is in the background', async () => {
    AppState.currentState = 'background';
    await run(() => capture.play(capture.files[0]));
    expect(player.dispose).toHaveBeenCalled();
    expect(player.play).not.toHaveBeenCalled();
    AppState.currentState = 'active';
  });

  it('stops when the app goes to the background', async () => {
    await run(() => capture.play(capture.files[0]));
    await act(async () => setAppState('background'));
    expect(player.dispose).toHaveBeenCalled();
    expect(capture.playingId).toBeUndefined();
    AppState.currentState = 'active';
  });
});

describe('dictation', () => {
  const start = async () => {
    await run(() => capture.toggleDictation());
  };

  it('listens in Vietnamese and passes the text on', async () => {
    await start();
    expect(dictationOptions).toMatchObject({ locale: 'vi-VN', offline: false });
    expect(dictation.start).toHaveBeenCalled();
    expect(capture.dictating).toBe(true);
    expect(capture.audioBusy).toBe(true);
    act(() => dictationOptions.onText('xin chào'));
    expect(onText).toHaveBeenCalledWith('xin chào');
  });

  it('listens in English and offline when asked', async () => {
    await act(async () => view.unmount());
    mockLanguage = 'en';
    await act(async () => {
      view = TestRenderer.create(<Harness visible offline />);
    });
    await start();
    expect(dictationOptions).toMatchObject({ locale: 'en-US', offline: true });
  });

  it('a second tap asks the recogniser to stop', async () => {
    await start();
    await start();
    expect(dictation.stop).toHaveBeenCalled();
  });

  it('keeps the microphone briefly for the final text', async () => {
    await start();
    act(() => dictationOptions.onStop());
    expect(capture.dictating).toBe(false);
    expect(acquireMicrophone('recording')).toBeUndefined();
    act(() => dictationOptions.onText('cuối'));
    expect(onText).toHaveBeenCalledWith('cuối');
    expect(dictation.dispose).toHaveBeenCalled();
    const lease = acquireMicrophone('recording');
    expect(lease).toBeDefined();
    lease!.release();
  });

  it('frees the microphone after the wait even with no final text', async () => {
    await start();
    act(() => dictationOptions.onStop());
    act(() => {
      jest.advanceTimersByTime(1200);
    });
    expect(dictation.dispose).toHaveBeenCalled();
    const lease = acquireMicrophone('recording');
    expect(lease).toBeDefined();
    lease!.release();
  });

  it('reports a recogniser error and frees the microphone', async () => {
    await start();
    act(() => dictationOptions.onError(new Error('noSpeechDetected')));
    expect(capture.dictating).toBe(false);
    expect(capture.error).toBe('evesense.nativeMedia.errors.noSpeechDetected');
    const lease = acquireMicrophone('dictation');
    expect(lease).toBeDefined();
    lease!.release();
  });

  it('says the microphone is busy', async () => {
    const other = acquireMicrophone('speaker')!;
    await start();
    expect(capture.error).toBe('evesense.speaker.micBusy');
    expect(createNativeDictation).not.toHaveBeenCalled();
    other.release();
  });

  it('reports a denied permission', async () => {
    jest.mocked(requestCapturePermission).mockRejectedValueOnce(new Error('permissionDenied'));
    await start();
    expect(capture.error).toBe('evesense.nativeMedia.errors.permissionDenied');
    expect(capture.dictating).toBe(false);
  });

  it('reports a start failure', async () => {
    dictation.start.mockRejectedValueOnce(new Error('dictationUnavailable'));
    await start();
    expect(capture.error).toBe('evesense.nativeMedia.errors.dictationUnavailable');
  });

  it('falls back to a generic message for unknown errors', async () => {
    dictation.start.mockRejectedValueOnce(new Error('unknownThing'));
    await start();
    expect(capture.error).toBe('evesense.nativeMedia.errors.captureFailed');
  });

  it('marks ready from the recogniser', async () => {
    await start();
    act(() => dictationOptions.onReady());
    expect(capture.dictating).toBe(true);
  });

  it('stops when the app goes to the background', async () => {
    await start();
    await act(async () => setAppState('background'));
    expect(dictation.dispose).toHaveBeenCalled();
    expect(capture.dictating).toBe(false);
    act(() => dictationOptions.onText('late'));
    expect(onText).not.toHaveBeenCalledWith('late');
    AppState.currentState = 'active';
  });

  it('is ignored while a picker is open', async () => {
    let finish!: (value: unknown) => void;
    jest.mocked(pickNativeImage).mockReturnValue(new Promise(resolve => (finish = resolve)) as never);
    let picking!: Promise<void>;
    act(() => {
      picking = capture.select('photos');
    });
    await start();
    expect(createNativeDictation).not.toHaveBeenCalled();
    await act(async () => {
      finish(undefined);
      await picking;
    });
  });
});

describe('hold to record', () => {
  it('does nothing when no recording is running', async () => {
    await run(() => capture.releaseRecording(true));
    await run(() => capture.releaseRecording(false));
    expect(capture.phase).toBe('idle');
  });

  it('refuses to record past three files', async () => {
    act(() => {
      capture.addFiles([file('a'), file('b'), file('c')]);
    });
    await run(() => capture.toggleRecording());
    expect(capture.error).toBe('evesense.nativeMedia.errors.tooManyFiles');
    expect(requestCapturePermission).not.toHaveBeenCalled();
  });

  it('says the microphone is busy', async () => {
    const other = acquireMicrophone('hands-free')!;
    await run(() => capture.toggleRecording());
    expect(capture.error).toBe('evesense.speaker.micBusy');
    other.release();
  });
});
