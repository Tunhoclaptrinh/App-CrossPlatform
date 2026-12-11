import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { AiVoicePersona, GestureSensitivity } from '@/types/evesense';

/**
 * JS side of the in-app Android module `EveSenseDevice` (android/.../evesense):
 * accelerometer shake detection and system text-to-speech. On platforms without
 * the module (iOS build not done yet, Jest) every call degrades to "unavailable".
 */
interface EveSenseDeviceNative {
  isShakeAvailable(): Promise<boolean>;
  startShake(thresholdG: number): Promise<boolean>;
  stopShake(): void;
  speak(text: string, language: string, pitch: number, rate: number): Promise<SpeakResult>;
  stopSpeaking(): void;
  scanQr(): Promise<string | null>;
  consumeWidgetAction(): Promise<string | null>;
  pinWidget(): Promise<boolean>;
  compressToWebp(
    base64: string,
    maxBytes: number,
    minEdge: number,
    minQuality: number,
  ): Promise<WebpResult>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

export type SpeakResult = 'ok' | 'languageFallback' | 'unavailable';

export interface WebpResult {
  base64: string;
  bytes: number;
  oversize: boolean;
  /** Hex SHA-256 of the WebP bytes. */
  sha256: string;
}

const native: EveSenseDeviceNative | undefined =
  Platform.OS === 'android' ? NativeModules.EveSenseDevice : undefined;

const WIDGET_ACTIONS = ['open', 'voice', 'camera', 'write', 'expense'] as const;
export type WidgetAction = (typeof WIDGET_ACTIONS)[number];

/** The shortcut tapped on the home screen widget, returned once. */
export async function consumeWidgetAction(): Promise<WidgetAction | undefined> {
  const action = await native?.consumeWidgetAction?.();
  return WIDGET_ACTIONS.find(item => item === action);
}

export async function pinCaptureWidget(): Promise<boolean> {
  return (await native?.pinWidget?.()) ?? false;
}

export const SHAKE_EVENT = 'EveSenseShake';

/** g-force a shake must exceed. "Thấp (Mạnh)" needs a hard shake. */
export const SHAKE_THRESHOLDS: Record<GestureSensitivity, number> = {
  low: 3.2,
  medium: 2.6,
  high: 2.0,
};

/** Pitch and rate multipliers that give each voice persona its character. */
export const VOICE_TUNING: Record<AiVoicePersona, { pitch: number; rate: number }> = {
  female_warm: { pitch: 1.15, rate: 1 },
  male_deep: { pitch: 0.8, rate: 0.95 },
  synth_modern: { pitch: 1.35, rate: 1.1 },
};

export function isDeviceModuleAvailable() {
  return native !== undefined;
}

export async function isShakeAvailable(): Promise<boolean> {
  try {
    return (await native?.isShakeAvailable()) ?? false;
  } catch {
    return false;
  }
}

/**
 * Screens currently listening, newest last. The native sensor is shared, so one
 * screen leaving must not switch it off for another that has just started.
 */
const shakeListeners: Array<{ threshold: number }> = [];

/**
 * Listens for shakes while the app is in the foreground (the native side pauses
 * with the app). Returns an unsubscribe function; a no-op when unsupported.
 */
export function subscribeShake(
  sensitivity: GestureSensitivity,
  onShake: (force: number) => void,
): () => void {
  if (!native) return () => undefined;
  const emitter = new NativeEventEmitter(native);
  const subscription = emitter.addListener(SHAKE_EVENT, (event: { force?: number }) =>
    onShake(event?.force ?? 0),
  );
  const listener = { threshold: SHAKE_THRESHOLDS[sensitivity] };
  shakeListeners.push(listener);
  native.startShake(listener.threshold).catch(() => undefined);
  return () => {
    const index = shakeListeners.indexOf(listener);
    if (index < 0) return;
    shakeListeners.splice(index, 1);
    subscription.remove();
    const remaining = shakeListeners[shakeListeners.length - 1];
    if (remaining) native.startShake(remaining.threshold).catch(() => undefined);
    else native.stopShake();
  };
}

/** Speaks `text` with the chosen persona; the speech rate setting scales the persona rate. */
export async function speak(
  text: string,
  persona: AiVoicePersona,
  speechRate = 1,
  language = 'vi-VN',
): Promise<SpeakResult> {
  const clean = text.trim();
  if (!native || !clean) return 'unavailable';
  const tuning = VOICE_TUNING[persona] ?? VOICE_TUNING.female_warm;
  try {
    return await native.speak(clean, language, tuning.pitch, tuning.rate * speechRate);
  } catch {
    return 'unavailable';
  }
}

export function stopSpeaking() {
  native?.stopSpeaking();
}

/** Google code scanner; null when cancelled, 'unavailable' without the module. */
export async function scanQrCode(): Promise<string | null | 'unavailable'> {
  if (!native) return 'unavailable';
  return native.scanQr();
}

/** SRS FR-CAP-05 limits: < 300 KB, long edge ≥ 1280 px, quality ≥ 45. */
export const WEBP_LIMITS = { maxBytes: 300 * 1024, minEdge: 1280, minQuality: 45 } as const;

/** WebP re-encode for upload; undefined when unavailable (the original is sent). */
export async function compressImageToWebp(base64: string) {
  if (!native) return undefined;
  try {
    return await native.compressToWebp(base64, WEBP_LIMITS.maxBytes, WEBP_LIMITS.minEdge, WEBP_LIMITS.minQuality);
  } catch {
    return undefined;
  }
}
