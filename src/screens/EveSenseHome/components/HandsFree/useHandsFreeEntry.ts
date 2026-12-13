import { useCallback, useRef } from 'react';
import { microphoneOwner } from './microphoneLease';

export const ENTRY_COOLDOWN_MS = 2000;

/** One entry window for the screen's shortcuts; it never steals a native microphone. */
export function useHandsFreeEntry() {
  const lastOpened = useRef(-Infinity);
  return useCallback((open: () => void, feedback: () => void, alreadyOpen = false) => {
    const owner = microphoneOwner();
    if (owner === 'recording' || owner === 'dictation' || owner === 'hands-free') return false;
    if (alreadyOpen || owner === 'speaker') return false;
    if (Date.now() - lastOpened.current < ENTRY_COOLDOWN_MS) return false;
    lastOpened.current = Date.now();
    open();
    feedback();
    return true;
  }, []);
}
