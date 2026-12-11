import { useEffect, useRef } from 'react';
import { AppState, NativeEventEmitter, NativeModules, Platform } from 'react-native';

/** Content shared into the app from other apps (Android module `EveSenseShare`). */
export interface SharedContent {
  text?: string;
  /** Copied into app storage, so the uri stays readable. */
  files: { uri: string; mimeType: string; name: string }[];
}

interface ShareNative {
  /** Removes and returns the waiting shares, so each arrives once. */
  consumeShares(): Promise<SharedContent[]>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

export const SHARE_EVENT = 'EveSenseShare';

const native = (): ShareNative | undefined =>
  Platform.OS === 'android' ? NativeModules.EveSenseShare : undefined;

/** Taken from native but not yet handed over (the listener went away meanwhile). */
const waiting: SharedContent[] = [];

/**
 * Calls `onShared` once for each share, only while `ready` is true. Shares made
 * before that (cold start, locked app) wait. Several waiting shares arrive as
 * several calls in a row, oldest first.
 */
export function useSharedContent(
  onShared: (content: SharedContent) => void,
  ready: boolean,
): void {
  const handler = useRef(onShared);
  handler.current = onShared;
  useEffect(() => {
    const module = native();
    if (!ready || !module) return;
    let active = true;
    const deliver = () => {
      while (active && waiting.length) {
        const share = waiting.shift() as SharedContent;
        try {
          handler.current({ text: share.text || undefined, files: share.files });
        } catch {
          // One failing share must not hold back the others.
        }
      }
    };
    const take = () => {
      module
        .consumeShares()
        .then(shares => {
          waiting.push(...shares);
          deliver();
        })
        .catch(() => undefined);
    };
    deliver();
    take();
    const arrived = new NativeEventEmitter(module).addListener(SHARE_EVENT, take);
    const resumed = AppState.addEventListener('change', state => {
      if (state === 'active') take();
    });
    return () => {
      active = false;
      arrived.remove();
      resumed.remove();
    };
  }, [ready]);
}
