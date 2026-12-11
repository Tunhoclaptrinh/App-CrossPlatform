import { useCallback, useEffect, useState } from 'react';
import { isShakeAvailable, subscribeShake } from '@/services/device';
import { haptics } from '@/utils/haptics';
import type { GestureSensitivity } from '@/types/evesense';

/** The sensor test turns itself off after this long without a shake. */
export const SHAKE_TEST_MS = 15000;

export type ShakeTestStatus =
  | 'idle'
  | 'waiting'
  | 'detected'
  | 'timeout'
  | 'unavailable';

/**
 * Listens to the real accelerometer once, with the chosen sensitivity. It only
 * reports the shake; nothing is run.
 */
export function useShakeTest(sensitivity: GestureSensitivity) {
  const [status, setStatus] = useState<ShakeTestStatus>('idle');
  const waiting = status === 'waiting';

  useEffect(() => {
    if (!waiting) return;
    let closed = false;
    const unsubscribe = subscribeShake(sensitivity, () => {
      haptics.heavy();
      setStatus('detected');
    });
    const timer = setTimeout(() => setStatus('timeout'), SHAKE_TEST_MS);
    isShakeAvailable().then(available => {
      if (!closed && !available) setStatus('unavailable');
    });
    return () => {
      closed = true;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [waiting, sensitivity]);

  const toggle = useCallback(
    () => setStatus(value => (value === 'waiting' ? 'idle' : 'waiting')),
    [],
  );

  return { status, waiting, toggle };
}
