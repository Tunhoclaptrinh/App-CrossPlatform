import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { createNativeDictation } from '@/services/evesense/nativeMedia';
import { acquireMicrophone, type MicrophoneLease } from './microphoneLease';

/** Listening turns itself off after this much silence. */
export const SILENCE_LIMIT_MS = 30000;
/** Android may deliver the final words shortly after the microphone stops. */
const RESTART_DELAY_MS = 900;

export type VoiceCommand = 'review' | 'discard';

export const normalizeVoice = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/gi, 'd').toLowerCase().replace(/[.!?,]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Only a whole utterance counts, so "gửi" inside a sentence stays content. */
export const parseVoiceCommand = (utterance: string): VoiceCommand | undefined => {
  const words = normalizeVoice(utterance);
  if (['gui', 'gui di', 'dong y', 'send', 'send it', 'yes', 'confirm'].includes(words)) return 'review';
  if (['bo', 'bo di', 'huy', 'thoi', 'cancel', 'no'].includes(words)) return 'discard';
  return undefined;
};

type Dictation = Awaited<ReturnType<typeof createNativeDictation>>;

export interface HandsFreeOptions {
  active: boolean;
  locale: string;
  offline: boolean;
  onCommand: (command: VoiceCommand, transcript: string) => void;
  /** The speaker controller consumes whole utterances without changing legacy dictation. */
  onUtterance?: (text: string) => boolean;
  ownership?: MicrophoneLease;
  onSilence?: () => void;
  onActivity?: () => void;
}

/**
 * Keeps foreground dictation running by starting a new recognizer after each
 * utterance. Stops on silence, background, errors or when `active` turns off.
 */
export function useHandsFree({ active, locale, offline, onCommand, onUtterance, ownership, onSilence, onActivity }: HandsFreeOptions) {
  const [committed, setCommitted] = useState('');
  const [partial, setPartial] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [paused, setPaused] = useState(false);
  const [revision, setRevision] = useState(0);
  const transcript = useRef('');
  const commandRef = useRef(onCommand);
  commandRef.current = onCommand;
  const utteranceRef = useRef(onUtterance);
  utteranceRef.current = onUtterance;
  const silenceRef = useRef(onSilence);
  silenceRef.current = onSilence;
  const activityRef = useRef(onActivity);
  activityRef.current = onActivity;
  const stopRef = useRef<() => void>(() => undefined);

  const clear = useCallback(() => {
    transcript.current = '';
    setCommitted('');
    setPartial('');
    setError('');
    setPaused(false);
  }, []);

  useEffect(() => {
    if (!active) clear();
  }, [active, clear]);

  useEffect(() => {
    if (!active || paused) return;
    const lease = ownership ?? acquireMicrophone('hands-free');
    if (!lease?.current()) {
      setError('captureBusy');
      setPaused(true);
      return;
    }
    let closed = false;
    let session: Dictation | undefined;
    let restart: ReturnType<typeof setTimeout> | undefined;
    let silence: ReturnType<typeof setTimeout> | undefined;
    let utterance = '';

    const armSilence = () => {
      if (silence) clearTimeout(silence);
      silence = setTimeout(() => {
        if (closed) return;
        setPaused(true);
        silenceRef.current?.();
      }, SILENCE_LIMIT_MS);
    };
    const finish = () => {
      const text = utterance.trim();
      utterance = '';
      setPartial('');
      if (!text) return false;
      if (utteranceRef.current) return utteranceRef.current(text);
      const command = parseVoiceCommand(text);
      if (command) {
        commandRef.current(command, transcript.current);
        return true;
      }
      transcript.current = [transcript.current, text].filter(Boolean).join(' ').slice(0, 4000);
      setCommitted(transcript.current);
      return false;
    };
    const schedule = () => {
      if (closed) return;
      setListening(false);
      if (restart) clearTimeout(restart);
      restart = setTimeout(() => {
        session?.dispose();
        session = undefined;
        if (!closed && !finish()) listen();
      }, RESTART_DELAY_MS);
    };
    const fail = (key: string) => {
      if (closed) return;
      setListening(false);
      setError(key);
      setPaused(true);
    };
    const listen = async () => {
      try {
        const next = await createNativeDictation({
          locale,
          offline,
          isCurrent: () => !closed && lease.current(),
          onReady: () => { if (!closed) setListening(true); },
          onText: text => {
            if (closed) return;
            utterance = text;
            setPartial(text);
            if (text.trim()) activityRef.current?.();
            armSilence();
          },
          onStop: schedule,
          onError: reason => {
            if (closed) return;
            // A quiet gap is normal here; keep listening until the silence limit.
            if (reason.message === 'noSpeechDetected') schedule();
            else fail(reason.message);
          },
        });
        if (closed) {
          next.dispose();
          return;
        }
        session = next;
        await next.start();
      } catch (reason) {
        fail(reason instanceof Error ? reason.message : 'captureFailed');
      }
    };

    setError('');
    armSilence();
    listen();
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') { stopRef.current(); setPaused(true); }
    });
    const stop = () => {
      closed = true;
      if (restart) clearTimeout(restart);
      if (silence) clearTimeout(silence);
      session?.dispose();
      session = undefined;
      if (!ownership) lease.release();
      setListening(false);
    };
    stopRef.current = stop;
    return () => {
      stop();
      if (stopRef.current === stop) stopRef.current = () => undefined;
      subscription.remove();
      // Keep words already heard when the user pauses.
      const text = utterance.trim();
      if (!utteranceRef.current && text && !parseVoiceCommand(text)) {
        transcript.current = [transcript.current, text].filter(Boolean).join(' ').slice(0, 4000);
        setCommitted(transcript.current);
        setPartial('');
      }
    };
  }, [active, paused, locale, offline, ownership, revision]);

  return {
    transcript: [committed, partial].filter(Boolean).join(' '),
    listening,
    paused,
    error,
    pause: () => { stopRef.current(); setPaused(true); },
    resume: () => { setPaused(false); setRevision(value => value + 1); },
  };
}
