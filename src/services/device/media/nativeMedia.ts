import { PermissionsAndroid, Platform } from 'react-native';
import { generateId } from '@/utils/id';
import { parseImageDataUri } from './media';
import {
  FILE_MIME_TYPES,
  MAX_FILE_BYTES,
  validateCapturedFile,
} from './fileAttachments';
import type { CapturedFile, FileMimeType } from './fileAttachments';
import type { RecordingPort } from './recordingSession';

export async function requestCapturePermission(kind: 'camera' | 'microphone') {
  if (Platform.OS !== 'android') return; // iOS native modules request their own permissions.
  const permission =
    kind === 'camera'
      ? PermissionsAndroid.PERMISSIONS.CAMERA
      : PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  if (await PermissionsAndroid.check(permission)) return;
  const result = await PermissionsAndroid.request(permission);
  if (result !== PermissionsAndroid.RESULTS.GRANTED)
    throw new Error(`${kind}Denied`);
}

export async function removeOwnedMedia(path?: string) {
  if (!path) return;
  const {
    FileSystem,
    Dirs,
  }: typeof import('react-native-file-access') = require('react-native-file-access');
  const normalized = decodeURIComponent(path.replace(/^file:\/\//, ''));
  // Never unlink an original file selected from a provider or a user-supplied path.
  if (!normalized.startsWith(`${Dirs.CacheDir}/`)) return;
  const relative = normalized.slice(Dirs.CacheDir.length + 1);
  if (!/^(?:[a-fA-F0-9-]{36}\/)?evesense-[A-Za-z0-9._-]+$/.test(relative))
    return;
  if (await FileSystem.exists(normalized)) await FileSystem.unlink(normalized);
}

export async function pickNativeImage(
  source: 'camera' | 'photos',
  isCurrent: () => boolean,
) {
  const picker: typeof import('react-native-image-picker') = require('react-native-image-picker');
  if (source === 'camera') await requestCapturePermission('camera');
  if (!isCurrent()) return;
  const options = {
    mediaType: 'photo' as const,
    includeBase64: true,
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 0.7 as const,
    selectionLimit: 1,
    conversionQuality: 0.75,
    assetRepresentationMode: 'compatible' as const,
  };
  const response = await (source === 'camera'
    ? picker.launchCamera({ ...options, saveToPhotos: false })
    : picker.launchImageLibrary(options));
  if (response.didCancel) return;
  if (response.errorCode)
    throw new Error(
      response.errorCode === 'permission'
        ? 'cameraDenied'
        : 'imageCaptureFailed',
    );
  const asset = response.assets?.[0];
  if (!asset?.base64 || !asset.type) throw new Error('invalidFile');
  const image = parseImageDataUri(`data:${asset.type};base64,${asset.base64}`);
  if (!image) throw new Error('invalidFile');
  return image;
}

const MIME_ALIASES: Readonly<Record<string, FileMimeType>> = {
  'audio/x-wav': 'audio/wav',
  'audio/wave': 'audio/wav',
  'audio/x-m4a': 'audio/mp4',
  'text/comma-separated-values': 'text/csv',
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type SharedRejection = 'photoLimit' | 'unsupported' | 'tooLarge' | 'tooMany' | 'unreadable';

export interface SharedFiles {
  /** The first shared photo, not yet re-encoded. */
  image?: { base64: string; mimeType: string };
  files: CapturedFile[];
  rejected: SharedRejection[];
}

/** Reads files another app shared into app storage. Nothing is sent from here. */
export async function readSharedFiles(
  shared: { uri: string; mimeType: string; name: string }[],
): Promise<SharedFiles> {
  const result: SharedFiles = { files: [], rejected: [] };
  if (!shared.length) return result;
  const {
    FileSystem,
  }: typeof import('react-native-file-access') = require('react-native-file-access');
  for (const item of shared) {
    const photo = item.mimeType.startsWith('image/');
    const mimeType = MIME_ALIASES[item.mimeType] ?? (item.mimeType as FileMimeType);
    if (!photo && !FILE_MIME_TYPES.includes(mimeType)) {
      result.rejected.push('unsupported');
      continue;
    }
    if (photo && result.image) {
      result.rejected.push('photoLimit');
      continue;
    }
    try {
      const path = item.uri.replace(/^file:\/\//, '');
      const stat = await FileSystem.stat(path);
      if (stat.size > (photo ? MAX_IMAGE_BYTES * 3 : MAX_FILE_BYTES)) {
        result.rejected.push('tooLarge');
        continue;
      }
      const base64 = await FileSystem.readFile(path, 'base64');
      if (photo) {
        result.image = { base64, mimeType: item.mimeType };
        continue;
      }
      result.files.push(
        validateCapturedFile({
          id: generateId(),
          name: item.name || 'attachment',
          mimeType,
          byteLength: stat.size,
          base64,
          uri: item.uri.startsWith('/') ? `file://${item.uri}` : item.uri,
          ownedCachePath: item.uri,
          textContent: mimeType.startsWith('text/') ? await FileSystem.readFile(path, 'utf8') : undefined,
        }),
      );
    } catch {
      result.rejected.push('unreadable');
    }
  }
  return result;
}

export async function pickNativeDocument(): Promise<CapturedFile | undefined> {
  const picker: typeof import('@react-native-documents/picker') = require('@react-native-documents/picker');
  const {
    FileSystem,
  }: typeof import('react-native-file-access') = require('react-native-file-access');
  const aliases = MIME_ALIASES;
  let owned: string | undefined;
  try {
    const [selected] = await picker.pick({
      type:
        Platform.OS === 'ios'
          ? [
              picker.types.pdf,
              picker.types.audio,
              picker.types.plainText,
              picker.types.csv,
            ]
          : [...FILE_MIME_TYPES, ...Object.keys(aliases)],
      allowMultiSelection: false,
    });
    const mimeType = aliases[selected.type ?? ''] ?? selected.type;
    if (
      !selected.hasRequestedType ||
      !FILE_MIME_TYPES.includes(mimeType as FileMimeType)
    )
      throw new Error('unsupportedFile');
    if (selected.size === null) throw new Error('fileSizeUnknown');
    if (selected.size > MAX_FILE_BYTES) throw new Error('fileTooLarge');
    const id = generateId();
    const [copy] = await picker.keepLocalCopy({
      destination: 'cachesDirectory',
      files: [
        {
          uri: selected.uri,
          fileName: `evesense-${id}-${(selected.name ?? 'attachment').replace(
            /[^a-zA-Z0-9._-]/g,
            '_',
          )}`,
        },
      ],
    });
    if (copy.status !== 'success') throw new Error('cannotReadFile');
    owned = copy.localUri;
    const path = owned.replace(/^file:\/\//, '');
    const stat = await FileSystem.stat(path);
    if (stat.size > MAX_FILE_BYTES) throw new Error('fileTooLarge');
    const base64 = await FileSystem.readFile(path, 'base64');
    return validateCapturedFile({
      id,
      name: selected.name ?? 'attachment',
      mimeType: mimeType as FileMimeType,
      byteLength: stat.size,
      base64,
      uri: owned,
      ownedCachePath: owned,
      textContent: mimeType?.startsWith('text/')
        ? await FileSystem.readFile(path, 'utf8')
        : undefined,
    });
  } catch (error) {
    await removeOwnedMedia(owned);
    if (
      picker.isErrorWithCode(error) &&
      error.code === picker.errorCodes.OPERATION_CANCELED
    )
      return;
    throw error;
  }
}

export async function createNativeRecordingPort(): Promise<RecordingPort> {
  const {
    createSound,
    AudioEncoderAndroidType,
    AudioSourceAndroidType,
    OutputFormatAndroidType,
  }: typeof import('react-native-nitro-sound') = require('react-native-nitro-sound');
  const {
    FileSystem,
    Dirs,
  }: typeof import('react-native-file-access') = require('react-native-file-access');
  const sound = createSound();
  const id = generateId();
  const name = `evesense-${id}.m4a`;
  const path = `${Dirs.CacheDir}/${name}`;
  return {
    requestPermission: () => requestCapturePermission('microphone'),
    async start(onProgress) {
      sound.setSubscriptionDuration(0.25);
      sound.addRecordBackListener(event =>
        onProgress({
          durationMs: event.currentPosition,
          metering: event.currentMetering,
        }),
      );
      try {
        await sound.startRecorder(
          path,
          {
            AudioSourceAndroid: AudioSourceAndroidType.MIC,
            OutputFormatAndroid: OutputFormatAndroidType.MPEG_4,
            AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
            AudioChannels: 1,
            AudioSamplingRate: 22050,
            AudioEncodingBitRate: 64000,
            AVFormatIDKeyIOS: 'aac',
            AVNumberOfChannelsKeyIOS: 1,
            AVSampleRateKeyIOS: 22050,
          },
          true,
        );
        return path;
      } catch (error) {
        await sound.stopRecorder().catch(() => undefined);
        await removeOwnedMedia(path);
        throw error;
      }
    },
    async stop() {
      await sound.stopRecorder();
      return path;
    },
    async read(recordedPath, durationMs) {
      const stat = await FileSystem.stat(recordedPath);
      if (stat.size > MAX_FILE_BYTES) throw new Error('fileTooLarge');
      return validateCapturedFile({
        id,
        name,
        mimeType: 'audio/mp4',
        uri: `file://${path}`,
        ownedCachePath: path,
        durationMs,
        byteLength: stat.size,
        base64: await FileSystem.readFile(path, 'base64'),
      });
    },
    removeOwned: removeOwnedMedia,
    async release() {
      sound.removeRecordBackListener();
      sound.dispose();
    },
  };
}

export async function createNativePlayer(onEnded: () => void) {
  const {
    createSound,
  }: typeof import('react-native-nitro-sound') = require('react-native-nitro-sound');
  const player = createSound();
  player.addPlaybackEndListener(onEnded);
  return {
    play: (uri: string) => player.startPlayer(uri),
    stop: () => player.stopPlayer(),
    async dispose() {
      try {
        await player.stopPlayer();
      } finally {
        player.removePlaybackEndListener();
        player.dispose();
      }
    },
  };
}

/** Explicit foreground dictation only. Edge mode forbids recognizer network fallback. */
export async function createNativeDictation(options: {
  locale: string;
  offline: boolean;
  isCurrent: () => boolean;
  onReady: () => void;
  onText: (text: string) => void;
  onStop: () => void;
  onError: (error: Error) => void;
}) {
  const {
    SpeechRecognitionError,
  }: typeof import('react-native-nitro-speech') = require('react-native-nitro-speech');
  const {
    NitroModules,
  }: typeof import('react-native-nitro-modules') = require('react-native-nitro-modules');
  // Each draft owns its recognizer; late cleanup cannot clear another draft's callbacks.
  const speech =
    NitroModules.createHybridObject<
      typeof import('react-native-nitro-speech').NitroSpeech
    >('NitroSpeech');
  const SpeechRecognizer = speech.recognizer;
  let closed = false;
  let receivedText = false;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancelTimer = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
  };
  const current = () => !closed && options.isCurrent();
  const clear = () => {
    SpeechRecognizer.onReadyForSpeech = undefined;
    SpeechRecognizer.onResult = undefined;
    SpeechRecognizer.onRecordingStopped = undefined;
    SpeechRecognizer.onError = undefined;
    SpeechRecognizer.onPermissionDenied = undefined;
  };
  SpeechRecognizer.onReadyForSpeech = () => {
    stopped = false;
    cancelTimer();
    timer = setTimeout(() => {
      if (current()) SpeechRecognizer.stopListening();
    }, 60000);
    if (current()) options.onReady();
    else SpeechRecognizer.stopListening();
  };
  SpeechRecognizer.onResult = batches => {
    const text = batches.join(' ').trim();
    if (text) {
      receivedText = true;
      if (stopped) cancelTimer();
    }
    if (current()) options.onText(text);
  };
  SpeechRecognizer.onRecordingStopped = () => {
    stopped = true;
    cancelTimer();
    if (current()) options.onStop();
    // Android can deliver final results after the microphone stops.
    if (!receivedText)
      timer = setTimeout(() => {
        if (current() && !receivedText)
          options.onError(new Error('noSpeechDetected'));
      }, 1000);
  };
  SpeechRecognizer.onError = code => {
    cancelTimer();
    if (current())
      options.onError(
        new Error(
          code === SpeechRecognitionError.OnDeviceNotSupported ||
          code === SpeechRecognitionError.OnDeviceModelNotInstalled
            ? 'offlineSpeechUnavailable'
            : 'speechUnavailable',
        ),
      );
  };
  SpeechRecognizer.onPermissionDenied = () => {
    cancelTimer();
    if (current()) options.onError(new Error('microphoneDenied'));
  };
  return {
    async start() {
      await requestCapturePermission('microphone');
      if (!current()) return;
      if (options.offline) {
        if (!SpeechRecognizer.onDeviceRecognitionAvailable(options.locale))
          throw new Error('offlineSpeechUnavailable');
        const locales = await SpeechRecognizer.getSupportedLocales();
        const normalize = (locale: string) =>
          locale.replace(/_/g, '-').toLowerCase();
        if (
          !locales.installedLocales.some(
            locale => normalize(locale) === normalize(options.locale),
          )
        )
          throw new Error('offlineSpeechUnavailable');
        if (!current()) return;
      }
      timer = setTimeout(() => {
        if (current()) {
          SpeechRecognizer.stopListening();
          options.onError(new Error('speechUnavailable'));
        }
      }, 12000);
      SpeechRecognizer.startListening({
        locale: options.locale,
        onDevice: options.offline ? 'require' : undefined,
        autoFinishRecognitionMs: 15000,
        startHapticFeedbackStyle: 'none',
        stopHapticFeedbackStyle: 'none',
      });
    },
    stop() {
      SpeechRecognizer.stopListening();
    },
    dispose() {
      closed = true;
      cancelTimer();
      SpeechRecognizer.stopListening();
      clear();
    },
  };
}
