import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

/** JS side of `EveSenseCapture` (Android only; elsewhere every call is unavailable). */
export interface ImageEdits {
  /** Clockwise degrees: 0, 90, 180 or 270. */
  rotate?: number;
  crop?: ImageBox;
  covers?: ImageBox[];
  strokes?: Array<Array<{ x: number; y: number }>>;
}
/** Fractions (0-1) of the rotated image. */
export interface ImageBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface EditedImage {
  base64: string;
  width: number;
  height: number;
}

interface CaptureNative {
  recognizeText(base64: string): Promise<string>;
  editImage(base64: string, edits: ImageEdits): Promise<EditedImage>;
  copyText(text: string): Promise<boolean>;
  getLocation(): Promise<{ latitude: number; longitude: number } | null>;
  openCalendarEvent(title: string, notes: string): Promise<boolean>;
  isUnmeteredNetwork(): Promise<boolean>;
}

const native = (): CaptureNative | undefined =>
  Platform.OS === 'android' ? NativeModules.EveSenseCapture : undefined;

export function hasCaptureTools() {
  return native() !== undefined;
}

export async function recognizeText(base64: string): Promise<string> {
  const module = native();
  if (!module) throw new Error('ocrUnavailable');
  return module.recognizeText(base64);
}

export async function editImage(base64: string, edits: ImageEdits): Promise<EditedImage> {
  const module = native();
  if (!module) throw new Error('editFailed');
  return module.editImage(base64, edits);
}

export async function copyText(text: string): Promise<boolean> {
  return (await native()?.copyText(text)) ?? false;
}

/** "lat, lon" with about 11 m precision, or undefined when refused or unknown. */
export async function currentLocationText(): Promise<string | undefined> {
  const module = native();
  if (!module) return undefined;
  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION);
  if (granted !== PermissionsAndroid.RESULTS.GRANTED) return undefined;
  const position = await module.getLocation();
  return position ? `${position.latitude.toFixed(4)}, ${position.longitude.toFixed(4)}` : undefined;
}

export async function openCalendarEvent(title: string, notes: string): Promise<boolean> {
  return (await native()?.openCalendarEvent(title, notes)) ?? false;
}

export async function isUnmeteredNetwork(): Promise<boolean> {
  return (await native()?.isUnmeteredNetwork()) ?? true;
}
