import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { consumeWidgetAction } from '@/services/device/eveSenseDevice';
import type { WidgetAction } from '@/services/device/eveSenseDevice';

/** Runs widget shortcuts on launch and on resume, once Capture can take them. */
export function useWidgetActions(ready: boolean, run: (action: WidgetAction) => void) {
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    if (!ready) return;
    const take = () => {
      consumeWidgetAction()
        .then(action => action && runRef.current(action))
        .catch(() => undefined);
    };
    take();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') take();
    });
    return () => subscription.remove();
  }, [ready]);
}
