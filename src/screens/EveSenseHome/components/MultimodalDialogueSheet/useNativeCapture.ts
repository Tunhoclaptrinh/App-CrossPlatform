import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  createNativeDictation,
  createNativePlayer,
  createNativeRecordingPort,
  pickNativeDocument,
  pickNativeImage,
  removeOwnedMedia,
  requestCapturePermission,
} from '@/services/evesense/nativeMedia';
import { createRecordingSession } from '@/services/evesense/recordingSession';
import type { RecordingPhase } from '@/services/evesense/recordingSession';
import { MAX_FILE_COUNT } from '@/services/evesense/fileAttachments';
import type { CapturedFile } from '@/services/evesense/fileAttachments';
import type { ImageAttachment } from '@/services/evesense/media';
import { acquireMicrophone, type MicrophoneLease } from '../HandsFree/microphoneLease';
import { localeTag } from '@/utils/localeTag';

/** Android can deliver the final text after recording-stopped; reserve the mic until it settles. */
const DICTATION_FINAL_MS = 1200;

/** Permission activities briefly background Android. Resume only while this draft still owns the request. */
async function waitUntilForeground(): Promise<boolean> {
  if (AppState.currentState === 'active') return true;
  return new Promise(resolve => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        clearTimeout(timer);
        subscription.remove();
        resolve(true);
      }
    });
    const timer = setTimeout(() => {
      subscription.remove();
      resolve(false);
    }, 1500);
  });
}

export function useNativeCapture(
  visible: boolean,
  draftId: string | undefined,
  offline: boolean,
  onImage: (image: ImageAttachment) => void,
  onText: (text: string) => void,
) {
  const { i18n, t } = useTranslation();
  const [files, setFiles] = useState<CapturedFile[]>([]);
  const [phase, setPhase] = useState<RecordingPhase>('idle');
  const [durationMs, setDurationMs] = useState(0);
  const [dictating, setDictating] = useState(false);
  const [picking, setPicking] = useState(false);
  const [playingId, setPlayingId] = useState<string>();
  const [error, setError] = useState('');
  const generation = useRef(0);
  const audioGeneration = useRef(0);
  const fileRef = useRef<CapturedFile[]>([]);
  const recorder = useRef<
    ReturnType<typeof createRecordingSession> | undefined
  >(undefined);
  const recognizer = useRef<
    Awaited<ReturnType<typeof createNativeDictation>> | undefined
  >(undefined);
  const player = useRef<
    Awaited<ReturnType<typeof createNativePlayer>> | undefined
  >(undefined);
  const pending = useRef(false);
  const listening = useRef(false);
  const microphone = useRef<MicrophoneLease | undefined>(undefined);
  const dictationFinal = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The finger left the mic while the recorder was still starting. */
  const releaseRequest = useRef<'keep' | 'discard' | undefined>(undefined);
  const onImageRef = useRef(onImage);
  const onTextRef = useRef(onText);
  onImageRef.current = onImage;
  onTextRef.current = onText;
  const report = useCallback(
    (reason: unknown) => {
      const key = reason instanceof Error ? reason.message : 'captureFailed';
      if (key !== 'captureCancelled')
        setError(
          key === 'captureBusy' ? t('evesense.speaker.micBusy') : t(`evesense.nativeMedia.errors.${key}`, {
            defaultValue: t('evesense.nativeMedia.errors.captureFailed'),
          }),
        );
    },
    [t],
  );
  const stopAudio = useCallback(async () => {
    audioGeneration.current += 1;
    listening.current = false;
    const dictation = recognizer.current;
    recognizer.current = undefined;
    clearTimeout(dictationFinal.current);
    dictationFinal.current = undefined;
    const lease = microphone.current;
    microphone.current = undefined;
    const recording = recorder.current;
    recorder.current = undefined;
    const playback = player.current;
    player.current = undefined;
    try {
      try { dictation?.dispose(); }
      finally { await Promise.all([recording?.dispose(), playback?.dispose()]); }
    }
    finally { lease?.release(); }
  }, []);
  const finishDictation = useCallback((lease: MicrophoneLease) => {
    if (microphone.current !== lease) { lease.release(); return; }
    clearTimeout(dictationFinal.current);
    dictationFinal.current = undefined;
    const dictation = recognizer.current;
    recognizer.current = undefined;
    microphone.current = undefined;
    try { dictation?.dispose(); }
    finally { lease.release(); }
  }, []);
  useEffect(() => {
    generation.current += 1;
    setFiles([]);
    setPhase('idle');
    setDictating(false);
    setPicking(false);
    setPlayingId(undefined);
    setError('');
    return () => {
      generation.current += 1;
      pending.current = false;
      const previous = fileRef.current;
      fileRef.current = [];
      stopAudio()
        .catch(() => undefined)
        .finally(() => {
          Promise.all(
            previous.map(file => removeOwnedMedia(file.ownedCachePath)),
          ).catch(() => undefined);
        });
    };
  }, [visible, draftId, stopAudio]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        // Invalidate in-flight audio factories/permission prompts, but keep native picker results.
        stopAudio().catch(report);
        setPhase('idle');
        setDictating(false);
        setPlayingId(undefined);
      }
    });
    return () => subscription.remove();
  }, [stopAudio, report]);
  const appendFile = useCallback((file: CapturedFile) => {
    fileRef.current = [...fileRef.current, file];
    setFiles(fileRef.current);
  }, []);
  /** Files from outside the pickers; returns how many did not fit. */
  const addFiles = useCallback(
    (incoming: CapturedFile[]) => {
      const room = Math.max(0, MAX_FILE_COUNT - fileRef.current.length);
      incoming.slice(0, room).forEach(appendFile);
      const left = incoming.slice(room);
      Promise.all(left.map(file => removeOwnedMedia(file.ownedCachePath))).catch(() => undefined);
      return left.length;
    },
    [appendFile],
  );
  const select = async (source: 'camera' | 'photos' | 'document') => {
    if (pending.current || phase !== 'idle' || listening.current) return;
    if (source === 'document' && fileRef.current.length >= MAX_FILE_COUNT) {
      report(new Error('tooManyFiles'));
      return;
    }
    const token = generation.current;
    const current = () => generation.current === token && visible;
    pending.current = true;
    setPicking(true);
    setError('');
    try {
      if (source === 'document') {
        const file = await pickNativeDocument();
        if (file) {
          if (current()) appendFile(file);
          else await removeOwnedMedia(file.ownedCachePath);
        }
      } else {
        const image = await pickNativeImage(source, current);
        if (current() && image) onImageRef.current(image);
      }
    } catch (reason) {
      if (current()) report(reason);
    } finally {
      if (current()) {
        pending.current = false;
        setPicking(false);
      }
    }
  };
  const toggleRecording = async () => {
    if (pending.current || listening.current) return;
    const token = generation.current;
    let audioToken = audioGeneration.current;
    const current = () =>
      generation.current === token &&
      audioGeneration.current === audioToken &&
      visible;
    let ownedSession = recorder.current;
    let lease = microphone.current;
    pending.current = true;
    setError('');
    try {
      if (ownedSession?.phase === 'recording') {
        const file = await ownedSession.stop();
        if (current()) appendFile(file);
        else await removeOwnedMedia(file.ownedCachePath);
        await ownedSession.dispose();
        if (recorder.current === ownedSession) recorder.current = undefined;
      } else {
        if (fileRef.current.length >= MAX_FILE_COUNT)
          throw new Error('tooManyFiles');
        lease = acquireMicrophone('recording');
        if (!lease) throw new Error('captureBusy');
        microphone.current = lease;
        setPhase('starting');
        releaseRequest.current = undefined;
        recognizer.current?.dispose();
        recognizer.current = undefined;
        await player.current?.dispose();
        player.current = undefined;
        setPlayingId(undefined);
        await requestCapturePermission('microphone');
        if (
          generation.current !== token ||
          !visible ||
          !(await waitUntilForeground())
        )
          throw new Error('captureCancelled');
        audioToken = audioGeneration.current;
        // A permission activity may have released the old reservation on background.
        if (!lease.current()) {
          lease = acquireMicrophone('recording');
          if (!lease) throw new Error('captureBusy');
          microphone.current = lease;
        }
        const port = await createNativeRecordingPort();
        if (!current() || AppState.currentState !== 'active') {
          await port.release();
          return;
        }
        const session = createRecordingSession(port, (next, progress) => {
          if (current()) {
            setPhase(next === 'disposed' ? 'idle' : next);
            setDurationMs(Math.floor(progress.durationMs / 1000) * 1000);
          }
        });
        ownedSession = session;
        recorder.current = session;
        await session.start();
        // Permission UI can temporarily background the application.
        if (!current() || recorder.current !== session) await session.dispose();
        else if (releaseRequest.current) {
          if (releaseRequest.current === 'keep') appendFile(await session.stop());
          releaseRequest.current = undefined;
          await session.dispose();
          recorder.current = undefined;
        }
      }
    } catch (reason) {
      await ownedSession?.dispose().catch(() => undefined);
      if (recorder.current === ownedSession) recorder.current = undefined;
      if (generation.current === token && visible) {
        setPhase('idle');
        report(reason);
      }
    } finally {
      if (!ownedSession || recorder.current !== ownedSession || ownedSession.phase !== 'recording') {
        lease?.release();
        if (microphone.current === lease) microphone.current = undefined;
      }
      if (generation.current === token) {
        pending.current = false;
        if (!recorder.current) setPhase('idle');
      }
    }
  };
  /** End of a hold-to-record gesture: keep the clip or throw it away. */
  const releaseRecording = async (keep: boolean) => {
    if (pending.current) {
      releaseRequest.current = keep ? 'keep' : 'discard';
      return;
    }
    if (recorder.current?.phase !== 'recording') return;
    if (keep) await toggleRecording();
    else {
      await stopAudio().catch(report);
      setPhase('idle');
    }
  };
  const toggleDictation = async () => {
    if (listening.current) {
      recognizer.current?.stop();
      return;
    }
    if (pending.current || phase !== 'idle') return;
    pending.current = true;
    const token = generation.current;
    let audioToken = audioGeneration.current;
    const current = () =>
      generation.current === token &&
      audioGeneration.current === audioToken &&
      visible;
    setError('');
    setDictating(true);
    listening.current = true;
    let lease: MicrophoneLease | undefined;
    let started = false;
    try {
      lease = acquireMicrophone('dictation');
      if (!lease) throw new Error('captureBusy');
      microphone.current = lease;
      await player.current?.dispose();
      player.current = undefined;
      setPlayingId(undefined);
      await requestCapturePermission('microphone');
      if (
        generation.current !== token ||
        !visible ||
        !(await waitUntilForeground())
      )
        throw new Error('captureCancelled');
      audioToken = audioGeneration.current;
      if (!lease.current()) {
        lease = acquireMicrophone('dictation');
        if (!lease) throw new Error('captureBusy');
        microphone.current = lease;
      }
      const ownedLease = lease;
      listening.current = true;
      setDictating(true);
      recognizer.current?.dispose();
      const instance = await createNativeDictation({
        locale: localeTag(i18n.language),
        offline,
        isCurrent: () => current() && ownedLease.current(),
        onReady: () => {
          if (current() && ownedLease.current()) setDictating(true);
        },
        onText: text => {
          if (!current() || !ownedLease.current()) return;
          onTextRef.current(text);
          if (!listening.current) finishDictation(ownedLease);
        },
        onStop: () => {
          if (!current() || !ownedLease.current()) return;
          listening.current = false;
          setDictating(false);
          clearTimeout(dictationFinal.current);
          dictationFinal.current = setTimeout(() => finishDictation(ownedLease), DICTATION_FINAL_MS);
        },
        onError: reason => {
          if (!current() || !ownedLease.current()) return;
          listening.current = false;
          finishDictation(ownedLease);
          if (current()) {
            setDictating(false);
            report(reason);
          }
        },
      });
      if (
        !current() ||
        !listening.current ||
        AppState.currentState !== 'active'
      ) {
        instance.dispose();
        // Went to the background before any AppState event: stop quietly so the next tap works.
        if (current() && listening.current) {
          listening.current = false;
          setDictating(false);
        }
        return;
      }
      recognizer.current = instance;
      started = true;
      await instance.start();
    } catch (reason) {
      started = false;
      if (!lease || microphone.current === lease) listening.current = false;
      if (current()) {
        setDictating(false);
        report(reason);
      }
    } finally {
      if (lease && (!started || !current())) finishDictation(lease);
      if (generation.current === token) pending.current = false;
    }
  };
  const play = async (file: CapturedFile) => {
    if (pending.current || phase !== 'idle' || listening.current) return;
    pending.current = true;
    const token = generation.current;
    const audioToken = audioGeneration.current;
    const current = () =>
      generation.current === token &&
      audioGeneration.current === audioToken &&
      AppState.currentState === 'active';
    try {
      await player.current?.dispose();
      player.current = undefined;
      if (playingId === file.id) {
        setPlayingId(undefined);
        return;
      }
      const instance = await createNativePlayer(() => {
        if (generation.current === token) setPlayingId(undefined);
      });
      if (!current()) {
        await instance.dispose();
        return;
      }
      player.current = instance;
      await instance.play(file.uri);
      if (current()) setPlayingId(file.id);
      else await instance.dispose();
    } catch (reason) {
      if (generation.current === token) {
        setPlayingId(undefined);
        report(reason);
      }
    } finally {
      if (generation.current === token) pending.current = false;
    }
  };
  const remove = async (file: CapturedFile) => {
    if (pending.current) return;
    if (playingId === file.id) {
      await player.current?.dispose().catch(report);
      player.current = undefined;
      setPlayingId(undefined);
    }
    fileRef.current = fileRef.current.filter(item => item.id !== file.id);
    setFiles(fileRef.current);
    await removeOwnedMedia(file.ownedCachePath).catch(report);
  };
  // Bound file size at 64kbps: stop within one minute, well below the 2MiB file cap.
  useEffect(() => {
    if (phase === 'recording' && durationMs >= 60000) toggleRecording();
  });
  return {
    files,
    phase,
    durationMs,
    dictating,
    picking,
    playingId,
    error,
    select,
    addFiles,
    toggleRecording,
    releaseRecording,
    toggleDictation,
    play,
    remove,
    audioBusy: phase !== 'idle' || dictating,
  };
}
