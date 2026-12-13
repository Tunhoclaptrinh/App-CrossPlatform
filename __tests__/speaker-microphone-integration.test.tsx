import React from 'react';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useNativeCapture } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/useNativeCapture';
import { acquireMicrophone, microphoneOwner } from '@/screens/EveSenseHome/components/HandsFree/microphoneLease';
import * as native from '@/services/evesense/nativeMedia';
import type { RecordingPort } from '@/services/evesense/recordingSession';

let view: TestRenderer.ReactTestRenderer;
let capture: ReturnType<typeof useNativeCapture>;
let dictation: Parameters<typeof native.createNativeDictation>[0];
let port: RecordingPort;
let stateListeners: Set<(state: AppStateStatus) => void>;
const onText = jest.fn();
function Probe({ visible = true }: { visible?: boolean }) {
  capture = useNativeCapture(visible, 'speaker-mic-test', true, jest.fn(), onText);
  return null;
}
beforeEach(async () => {
  jest.useFakeTimers();
  await i18n.changeLanguage('vi');
  AppState.currentState = 'active';
  stateListeners = new Set();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, callback) => {
    stateListeners.add(callback);
    return { remove: () => { stateListeners.delete(callback); } };
  });
  onText.mockClear();
  port = { requestPermission: jest.fn(async () => undefined), start: jest.fn(async () => '/cache/speaker-test.m4a'),
    stop: jest.fn(async () => '/cache/speaker-test.m4a'), read: jest.fn(), removeOwned: jest.fn(async () => undefined), release: jest.fn(async () => undefined) };
  jest.spyOn(native, 'requestCapturePermission').mockResolvedValue(undefined);
  jest.spyOn(native, 'createNativeRecordingPort').mockResolvedValue(port);
  jest.spyOn(native, 'createNativeDictation').mockImplementation(async options => {
    dictation = options;
    return { start: jest.fn(async () => options.onReady()), stop: jest.fn(), dispose: jest.fn() };
  });
  await act(async () => { view = TestRenderer.create(<Probe />); });
});
afterEach(async () => {
  await act(async () => view.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
  expect(microphoneOwner()).toBeUndefined();
});

test('the recorder reserves the microphone before permission and releases only after disposal', async () => {
  let grant!: () => void;
  jest.mocked(native.requestCapturePermission).mockReturnValueOnce(new Promise<void>(resolve => { grant = resolve; }));
  let operation!: Promise<void>;
  await act(async () => { operation = capture.toggleRecording(); await Promise.resolve(); });
  expect(microphoneOwner()).toBe('recording');
  expect(acquireMicrophone('speaker')).toBeUndefined();
  expect(port.start).not.toHaveBeenCalled();
  await act(async () => { grant(); await operation; });
  expect(capture.phase).toBe('recording');
  await act(async () => capture.releaseRecording(false));
  expect(port.stop).toHaveBeenCalledTimes(1);
  expect(port.release).toHaveBeenCalledTimes(1);
  expect(microphoneOwner()).toBeUndefined();
});

test('recording and dictation both refuse an existing speaker lease without stopping it', async () => {
  const speaker = acquireMicrophone('speaker')!;
  try {
    await act(async () => capture.toggleRecording());
    await act(async () => capture.toggleDictation());
    expect(native.requestCapturePermission).not.toHaveBeenCalled();
    expect(port.start).not.toHaveBeenCalled();
    expect(native.createNativeDictation).not.toHaveBeenCalled();
    expect(speaker.current()).toBe(true);
    expect(capture.error).toBe(i18n.t('evesense.speaker.micBusy'));
  } finally { speaker.release(); }
});

test('Android final text after onStop is delivered before the mic is handed to the speaker', async () => {
  await act(async () => capture.toggleDictation());
  await act(async () => dictation.onStop());
  expect(capture.dictating).toBe(false);
  expect(microphoneOwner()).toBe('dictation');
  expect(acquireMicrophone('speaker')).toBeUndefined();
  await act(async () => dictation.onText('đây là chữ cuối được giữ'));
  expect(onText).toHaveBeenLastCalledWith('đây là chữ cuối được giữ');
  expect(microphoneOwner()).toBeUndefined();
  const speaker = acquireMicrophone('speaker')!;
  try {
    await act(async () => { dictation.onText('callback cũ'); dictation.onError(new Error('speechUnavailable')); jest.advanceTimersByTime(2000); });
    expect(speaker.current()).toBe(true);
    expect(onText).toHaveBeenCalledTimes(1);
  } finally { speaker.release(); }
});

test('dictation releases its final-result reservation when no final text arrives', async () => {
  await act(async () => capture.toggleDictation());
  await act(async () => dictation.onStop());
  expect(microphoneOwner()).toBe('dictation');
  await act(async () => { jest.advanceTimersByTime(2000); });
  expect(microphoneOwner()).toBeUndefined();
});

test('a rejected old dictation factory cannot release or stop the next draft recorder', async () => {
  let reject!: (reason: Error) => void;
  jest.mocked(native.createNativeDictation).mockReturnValueOnce(new Promise((_resolve, deny) => { reject = deny; }));
  let previous!: Promise<void>;
  await act(async () => { previous = capture.toggleDictation(); await Promise.resolve(); });
  expect(microphoneOwner()).toBe('dictation');
  await act(async () => view.update(<Probe visible={false} />));
  await act(async () => view.update(<Probe />));
  await act(async () => capture.toggleRecording());
  expect(microphoneOwner()).toBe('recording');
  await act(async () => { reject(new Error('microphoneDenied')); await previous; });
  expect(microphoneOwner()).toBe('recording');
  expect(port.stop).not.toHaveBeenCalled();
  expect(capture.phase).toBe('recording');
});

test('recording permission denial and dictation startup failure release their own mic token', async () => {
  jest.mocked(native.requestCapturePermission).mockRejectedValueOnce(new Error('microphoneDenied'));
  await act(async () => capture.toggleRecording());
  expect(microphoneOwner()).toBeUndefined();
  jest.mocked(native.createNativeDictation).mockRejectedValueOnce(new Error('speechUnavailable'));
  await act(async () => capture.toggleDictation());
  expect(microphoneOwner()).toBeUndefined();
});

test('returning from the permission activity never takes the mic from a newer speaker owner', async () => {
  let grant!: () => void;
  jest.mocked(native.requestCapturePermission).mockReturnValueOnce(new Promise<void>(resolve => { grant = resolve; }));
  let operation!: Promise<void>;
  await act(async () => { operation = capture.toggleRecording(); await Promise.resolve(); });
  await act(async () => {
    AppState.currentState = 'background';
    [...stateListeners].forEach(callback => callback('background'));
  });
  expect(microphoneOwner()).toBeUndefined();
  await act(async () => {
    AppState.currentState = 'active';
    [...stateListeners].forEach(callback => callback('active'));
  });
  const speaker = acquireMicrophone('speaker')!;
  try {
    await act(async () => { grant(); await operation; });
    expect(port.start).not.toHaveBeenCalled();
    expect(speaker.current()).toBe(true);
    expect(capture.error).toBe(i18n.t('evesense.speaker.micBusy'));
  } finally { speaker.release(); }
});
