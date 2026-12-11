import { Platform, Vibration } from 'react-native';
import { haptics } from '@/utils/haptics';

export type CaptureOutcome = 'success' | 'queued' | 'error';

/**
 * Android patterns (wait, buzz, wait, buzz ...) in ms, made to be told apart
 * without looking: two rising taps and a long one, two slow beats, three heavy ones.
 */
export const CAPTURE_RHYTHMS: Record<CaptureOutcome, number[]> = {
  success: [0, 30, 80, 30, 80, 90],
  queued: [0, 90, 200, 90],
  error: [0, 160, 90, 160, 90, 160],
};

/** A capture kept for a later send is neither delivered nor lost. */
export function captureOutcome(result: {
  success: boolean;
  delivery?: string;
  processingState?: string;
}): CaptureOutcome {
  if (result.delivery === 'queued' || result.processingState === 'queued') return 'queued';
  return result.success ? 'success' : 'error';
}

/** `spatial` is the "multi-beat vibration" setting; `enabled` the global haptics switch. */
export function playCaptureHaptic(outcome: CaptureOutcome, spatial: boolean, enabled: boolean) {
  if (!enabled) return;
  if (spatial && Platform.OS === 'android') {
    try {
      Vibration.vibrate(CAPTURE_RHYTHMS[outcome]);
    } catch {
      // A phone without a vibrator must not turn a saved capture into an error.
    }
    return;
  }
  if (outcome === 'success') haptics.success();
  else haptics.warning();
}
