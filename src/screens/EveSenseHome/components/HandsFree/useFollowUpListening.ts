import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';

const LEAD_MS = 1500;
const MAX_WAIT_MS = 60000;

/**
 * How long the reply takes to be read, erring on the long side so the microphone
 * does not open over the voice. The speech module reports no "finished" event.
 * Digits are read as whole words ("45.000"), so each one costs extra.
 */
export function estimateSpeechMs(text: string, rate: number) {
  const digits = text.match(/\d/g)?.length ?? 0;
  const reading = (text.trim().length * 80 + digits * 220) / Math.max(rate, 0.5);
  return Math.min(MAX_WAIT_MS, Math.round(LEAD_MS + reading));
}

/**
 * Continuous conversation: after a capture that started by voice has been sent
 * (by the user's own tap) and the reply read, listen once more. Every further
 * round needs new speech and a new confirmation, so it cannot run on its own.
 */
export function useFollowUpListening(onListen: () => void) {
  const listenRef = useRef(onListen);
  listenRef.current = onListen;
  const active = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const end = useCallback(() => {
    active.current = false;
    if (timer.current) clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') end();
    });
    return () => {
      subscription.remove();
      end();
    };
  }, [end]);

  return useMemo(
    () => ({
      /** The current capture came from hands-free listening. */
      begin: () => {
        end();
        active.current = true;
      },
      /** The user moved on: do not open the microphone. */
      end,
      /** The capture went through; `reply` is what is read (or shown). */
      replied: (reply: string, rate: number) => {
        if (!active.current) return;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          end();
          listenRef.current();
        }, estimateSpeechMs(reply, rate));
      },
    }),
    [end],
  );
}
