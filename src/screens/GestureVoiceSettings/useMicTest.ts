import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  createNativeDictation,
  requestCapturePermission,
} from '@/services/evesense/nativeMedia';
import { stopSpeaking } from '@/services/device';

export type MicTestPhase = 'idle' | 'preparing' | 'listening';

type Dictation = Awaited<ReturnType<typeof createNativeDictation>>;

/** Android pauses the app behind the permission dialog; wait until it is back. */
async function waitUntilForeground(): Promise<boolean> {
  if (AppState.currentState !== 'background') return true;
  return new Promise(resolve => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      clearTimeout(timer);
      subscription.remove();
      resolve(true);
    });
    const timer = setTimeout(() => {
      subscription.remove();
      resolve(false);
    }, 1500);
  });
}

/**
 * One round of real speech-to-text, only to try the mic. The words are shown on
 * screen and kept nowhere.
 */
export function useMicTest(locale: string, offline: boolean) {
  const [phase, setPhase] = useState<MicTestPhase>('idle');
  const [heard, setHeard] = useState('');
  /** Key under `evesense.nativeMedia.errors`. */
  const [error, setError] = useState('');
  const session = useRef<Dictation | undefined>(undefined);
  const generation = useRef(0);
  const busy = useRef(false);

  const cancel = useCallback(() => {
    generation.current += 1;
    busy.current = false;
    session.current?.dispose();
    session.current = undefined;
    setPhase('idle');
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      // Only an open microphone: the permission dialog also pauses the app.
      if (state === 'background' && session.current) cancel();
    });
    return () => {
      subscription.remove();
      generation.current += 1;
      session.current?.dispose();
      session.current = undefined;
    };
  }, [cancel]);

  const start = useCallback(async () => {
    cancel();
    const token = generation.current;
    const current = () => generation.current === token;
    const fail = (reason: unknown) => {
      if (!current()) return;
      busy.current = false;
      setPhase('idle');
      setError(reason instanceof Error ? reason.message : 'captureFailed');
    };
    busy.current = true;
    setHeard('');
    setError('');
    setPhase('preparing');
    stopSpeaking(); // the mic must not hear a voice preview
    try {
      await requestCapturePermission('microphone');
      if (!current()) return;
      if (!(await waitUntilForeground()) || !current()) {
        if (current()) cancel();
        return;
      }
      const next = await createNativeDictation({
        locale,
        offline,
        isCurrent: current,
        onReady: () => setPhase('listening'),
        onText: text => {
          if (text) setHeard(text);
        },
        onStop: () => {
          // The session stays: final words can still arrive.
          busy.current = false;
          setPhase('idle');
        },
        onError: fail,
      });
      if (!current()) {
        next.dispose();
        return;
      }
      session.current = next;
      await next.start();
    } catch (reason) {
      fail(reason);
    }
  }, [cancel, locale, offline]);

  const toggle = useCallback(() => {
    if (!busy.current) start();
    else if (phase === 'listening') session.current?.stop();
    else cancel();
  }, [phase, start, cancel]);

  return { phase, heard, error, toggle, cancel };
}
