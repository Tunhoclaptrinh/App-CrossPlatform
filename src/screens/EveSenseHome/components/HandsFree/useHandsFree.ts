import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { createNativeDictation } from '@/services/evesense/nativeMedia';

/** Listening turns itself off after this much silence. */
export const SILENCE_LIMIT_MS = 30000;
/** Android may deliver the final words shortly after the microphone stops. */
const RESTART_DELAY_MS = 900;

export type VoiceCommand = 'review' | 'discard';

/** Only a whole utterance counts, so "gửi" inside a sentence stays content. */
export const parseVoiceCommand = (utterance: string): VoiceCommand | undefined => {
  const words = utterance.trim().toLowerCase().replace(/[.!?,]+$/, '');
  if (['gửi', 'gửi đi', 'send', 'send it'].includes(words)) return 'review';
  if (['bỏ', 'bỏ đi', 'hủy', 'huỷ', 'cancel'].includes(words)) return 'discard';
  return undefined;
};

type Dictation = Awaited<ReturnType<typeof createNativeDictation>>;

export interface HandsFreeOptions {
  active: boolean;
  locale: string;
  offline: boolean;
  onCommand: (command: VoiceCommand, transcript: string) => void;
}

/**
 * Keeps foreground dictation running by starting a new recognizer after each
 * utterance. Stops on silence, background, errors or when `active` turns off.
 */
export function useHandsFree({ active, locale, offline, onCommand }: HandsFreeOptions) {
  const [committed, setCommitted] = useState('');
  const [partial, setPartial] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [paused, setPaused] = useState(false);
  const transcript = useRef('');
  const commandRef = useRef(onCommand);
  commandRef.current = onCommand;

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
    let closed = false;
    let session: Dictation | undefined;
    let restart: ReturnType<typeof setTimeout> | undefined;
    let silence: ReturnType<typeof setTimeout> | undefined;
    let utterance = '';

    const armSilence = () => {
      if (silence) clearTimeout(silence);
      silence = setTimeout(() => !closed && setPaused(true), SILENCE_LIMIT_MS);
    };
    const finish = () => {
      const text = utterance.trim();
      utterance = '';
      setPartial('');
      if (!text) return false;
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
          isCurrent: () => !closed,
          onReady: () => setListening(true),
          onText: text => {
            utterance = text;
            setPartial(text);
            armSilence();
          },
          onStop: schedule,
          onError: reason => {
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
      if (state === 'background') setPaused(true);
    });
    return () => {
      closed = true;
      if (restart) clearTimeout(restart);
      if (silence) clearTimeout(silence);
      subscription.remove();
      session?.dispose();
      setListening(false);
      // Keep words already heard when the user pauses.
      const text = utterance.trim();
      if (text && !parseVoiceCommand(text)) {
        transcript.current = [transcript.current, text].filter(Boolean).join(' ').slice(0, 4000);
        setCommitted(transcript.current);
        setPartial('');
      }
    };
  }, [active, paused, locale, offline]);

  return {
    transcript: [committed, partial].filter(Boolean).join(' '),
    listening,
    paused,
    error,
    pause: () => setPaused(true),
    resume: () => setPaused(false),
  };
}
