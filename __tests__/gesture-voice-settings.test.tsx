/**
 * @format
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { GestureVoiceSettingsScreen } from '../src/screens/GestureVoiceSettings';
import { SHAKE_TEST_MS } from '../src/screens/GestureVoiceSettings/useShakeTest';
import * as nativeMedia from '../src/services/evesense/nativeMedia';
import * as device from '../src/services/device/eveSenseDevice';
import { useAppStore } from '../src/hooks/useAppStore';
import '../src/i18n';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

type DictationOptions = Parameters<typeof nativeMedia.createNativeDictation>[0];

let view: ReactTestRenderer.ReactTestRenderer;
let shake: (() => void) | undefined;
let dictation: DictationOptions | undefined;
const stopShake = jest.fn();
const session = { start: jest.fn(), stop: jest.fn(), dispose: jest.fn() };

const text = () => JSON.stringify(view.toJSON());
const find = (testID: string) =>
  view.root.findAll(
    node =>
      node.props.testID === testID && typeof node.props.onPress === 'function',
  )[0];
const press = async (testID: string) => {
  await act(async () => find(testID).props.onPress());
};

beforeEach(async () => {
  jest.useFakeTimers();
  shake = undefined;
  dictation = undefined;
  jest.clearAllMocks();
  jest.spyOn(nativeMedia, 'requestCapturePermission').mockResolvedValue();
  jest
    .spyOn(nativeMedia, 'createNativeDictation')
    .mockImplementation(async options => {
      dictation = options;
      return session;
    });
  jest.spyOn(device, 'isShakeAvailable').mockResolvedValue(true);
  jest.spyOn(device, 'subscribeShake').mockImplementation((_, onShake) => {
    shake = () => onShake(3);
    return stopShake;
  });
  await act(async () => {
    view = ReactTestRenderer.create(
      <GestureVoiceSettingsScreen
        navigation={{ canGoBack: () => false, goBack: jest.fn() } as never}
        route={{ key: 'k', name: 'GestureVoiceSettings' } as never}
      />,
    );
  });
});

afterEach(async () => {
  await act(async () => view.unmount());
  jest.clearAllTimers();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('the mic runs real speech-to-text and shows what was heard', async () => {
  await press('try-mic');
  expect(nativeMedia.requestCapturePermission).toHaveBeenCalledWith(
    'microphone',
  );
  expect(session.start).toHaveBeenCalled();
  await act(async () => {
    dictation!.onReady();
    dictation!.onText('mua hai quyển vở');
  });
  expect(text()).toContain('Đang nghe');
  expect(text()).toContain('mua hai quyển vở');
  await press('try-mic');
  expect(session.stop).toHaveBeenCalled();
});

test('a refused microphone is explained in plain words', async () => {
  jest
    .mocked(nativeMedia.requestCapturePermission)
    .mockRejectedValue(new Error('microphoneDenied'));
  await press('try-mic');
  expect(nativeMedia.createNativeDictation).not.toHaveBeenCalled();
  expect(text()).not.toContain('microphoneDenied');
  expect(
    view.root.findAll(node => node.props.accessibilityRole === 'alert').length,
  ).toBeGreaterThan(0);
});

test('the shake test listens to the sensor only after a tap and reports it', async () => {
  expect(device.subscribeShake).not.toHaveBeenCalled();
  await press('try-shake');
  expect(device.subscribeShake).toHaveBeenCalledWith(
    'medium',
    expect.any(Function),
  );
  await act(async () => shake!());
  expect(text()).toContain('Đã nhận cú lắc');
  expect(stopShake).toHaveBeenCalledTimes(1);
});

test('the shake test gives up after a while and turns the sensor off', async () => {
  await press('try-shake');
  await act(async () => {
    jest.advanceTimersByTime(SHAKE_TEST_MS);
  });
  expect(text()).toContain('Chưa thấy cú lắc nào');
  expect(stopShake).toHaveBeenCalledTimes(1);
});

test('the wake word is shown as unsupported and cannot be switched', () => {
  const wake = view.root.findAll(
    node => node.props.testID === 'switch-wake-word',
  )[0];
  expect(wake.props.disabled).toBe(true);
  expect(wake.props.value).toBe(false);
  expect(text()).toContain('Chưa hỗ trợ');
});

test('choosing a voice saves it and reads a preview in that voice', async () => {
  const speak = jest.spyOn(device, 'speak').mockResolvedValue('ok');
  await press('voice-male_deep');
  expect(useAppStore.getState().voiceSettings.aiVoice).toBe('male_deep');
  expect(speak).toHaveBeenCalledWith(
    expect.any(String),
    'male_deep',
    1,
    'vi-VN',
  );
  expect(text()).toContain('Giọng trầm');
});
