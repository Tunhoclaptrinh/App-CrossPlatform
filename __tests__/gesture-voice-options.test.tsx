import React from 'react';
import { Alert, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { GestureVoiceSettingsScreen } from '@/screens/GestureVoiceSettings';
import * as device from '@/services/device/eveSenseDevice';
import { useAppStore } from '@/hooks/useAppStore';
import { DEFAULT_GESTURE_SETTINGS, DEFAULT_VOICE_SETTINGS } from '@/types/evesense';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
let view: TestRenderer.ReactTestRenderer;
const goBack = jest.fn();
const render = async (canGoBack = false) => {
  await act(async () => {
    view = TestRenderer.create(
      <GestureVoiceSettingsScreen
        navigation={{ canGoBack: () => canGoBack, goBack } as never}
        route={{ key: 'k', name: 'GestureVoiceSettings' } as never}
      />,
    );
  });
};
beforeEach(async () => {
  jest.useFakeTimers();
  await i18n.changeLanguage('en');
  useAppStore.setState({ language: 'en', gestureSettings: DEFAULT_GESTURE_SETTINGS, voiceSettings: DEFAULT_VOICE_SETTINGS } as never);
  jest.spyOn(device, 'isShakeAvailable').mockResolvedValue(true);
  jest.spyOn(device, 'stopSpeaking').mockImplementation(() => undefined);
  jest.spyOn(device, 'isDeviceModuleAvailable').mockReturnValue(false);
});
afterEach(async () => {
  await act(async () => view.unmount());
  jest.clearAllTimers();
  jest.useRealTimers();
  jest.restoreAllMocks();
  useAppStore.setState({ language: 'vi', gestureSettings: DEFAULT_GESTURE_SETTINGS, voiceSettings: DEFAULT_VOICE_SETTINGS } as never);
});

const gestures = () => useAppStore.getState().gestureSettings;
const voice = () => useAppStore.getState().voiceSettings;
const toggle = (testID: string, value: boolean) => {
  const node = view.root.findAll(item => item.props.testID === testID && item.props.onValueChange)[0];
  act(() => {
    node.props.onValueChange(value);
  });
};
const switchValue = (testID: string) => view.root.findAll(item => item.props.testID === testID && item.props.onValueChange)[0].props.value;
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
// AppSelect is memoized: find it by its props.
const selects = () =>
  view.root.findAll(node => node.props.sheetTitle === t('evesense.voiceLab.mappingTitle') && node.props.onSelect, { deep: false });
const press = async (testID: string) => {
  await act(async () => {
    await view.root.findAll(node => node.props.testID === testID && node.props.onPress)[0].props.onPress();
  });
};

describe('GestureVoiceSettings options', () => {
  it('stops any spoken preview when leaving', async () => {
    await render();
    await act(async () => view.unmount());
    expect(device.stopSpeaking).toHaveBeenCalled();
    await render();
  });

  it('offers a back button when there is somewhere to go', async () => {
    await render(true);
    const header = view.root.findAll(node => node.props.header && node.props.header.onBack)[0];
    act(() => {
    header.props.header.onBack();
  });
    expect(goBack).toHaveBeenCalled();
  });

  describe('switches', () => {
    it.each([
      ['switch-shake', 'shakeToTrigger'],
      ['switch-double-tap', 'doubleTapViewfinder'],
      ['switch-mic-key', 'holdToTalk'],
      ['switch-haptics', 'spatialHaptics'],
    ] as const)('%s saves %s', async (testID, key) => {
      await render();
      expect(switchValue(testID)).toBe(true);
      toggle(testID, false);
      expect(gestures()[key]).toBe(false);
      expect(switchValue(testID)).toBe(false);
    });

    it.each([
      ['switch-auto-read', 'autoReadResponses'],
      ['switch-conversation', 'continuousConversation'],
    ] as const)('%s saves %s', async (testID, key) => {
      await render();
      const before = voice()[key];
      toggle(testID, !before);
      expect(voice()[key]).toBe(!before);
    });
  });

  describe('shortcut actions', () => {
    it('has one picker per enabled shortcut', async () => {
      await render();
      expect(selects()).toHaveLength(3);
      toggle('switch-shake', false);
      toggle('switch-double-tap', false);
      expect(selects()).toHaveLength(1);
      toggle('switch-mic-key', false);
      expect(selects()).toHaveLength(0);
    });

    it('lists every action by name', async () => {
      await render();
      expect(selects()[0].props.options.map((option: { label: string }) => option.label)).toEqual(
        ['task_field', 'task_expense', 'task_inventory', 'voice_assistant', 'quick_capture', 'none'].map(action => t(`evesense.voiceLab.actions.${action}`)),
      );
    });

    it.each([
      [0, 'shakeAction', 'evesense.voiceLab.shakeGroup'],
      [1, 'doubleTapAction', null],
      [2, 'holdToTalkAction', null],
    ] as const)('picker %d saves %s and confirms it', async (index, key, gestureKey) => {
      await render();
      act(() => {
    selects()[index].props.onSelect('quick_capture');
  });
      expect(gestures()[key]).toBe('quick_capture');
      const confirmation = texts().find(text => text.includes(t('evesense.voiceLab.actions.quick_capture')) && text !== t('evesense.voiceLab.actions.quick_capture'));
      expect(confirmation).toBeDefined();
      if (gestureKey) expect(confirmation).toContain(t(gestureKey));
    });

    it('hides the confirmation after a few seconds', async () => {
      await render();
      act(() => {
    selects()[0].props.onSelect('none');
  });
      const notice = t('evesense.voiceLab.assigned', { gesture: t('evesense.voiceLab.shakeGroup'), action: t('evesense.voiceLab.actions.none') });
      expect(texts()).toContain(notice);
      act(() => {
        jest.advanceTimersByTime(3500);
      });
      expect(texts()).not.toContain(notice);
    });
  });

  it('saves the shake sensitivity', async () => {
    await render();
    const control = view.root.findAll(node => node.props.value === 'medium' && Array.isArray(node.props.options) && node.props.onChange, { deep: false })[0];
    act(() => {
    control.props.onChange('high');
  });
    expect(gestures().shakeSensitivity).toBe('high');
  });

  describe('voice preview', () => {
    it.each([
      ['unavailable', 'evesense.voiceLab.ttsUnavailable'],
      ['languageFallback', 'evesense.voiceLab.ttsFallback'],
    ] as const)('explains a %s result', async (result, key) => {
      jest.spyOn(device, 'speak').mockResolvedValue(result);
      await render();
      await press('voice-synth_modern');
      expect(texts()).toContain(t(key));
    });

    it('confirms the saved voice when the preview plays', async () => {
      jest.spyOn(device, 'speak').mockResolvedValue('ok');
      await render();
      await press('voice-female_warm');
      expect(texts()).toContain(t('evesense.voiceLab.voiceSaved', { voice: t('evesense.voiceLab.voices.female_warm.name') }));
    });
  });

  it('resets every gesture and voice setting', async () => {
    await render();
    toggle('switch-shake', false);
    act(() => {
    selects()[0].props.onSelect('none');
  });
    await press('reset-gestures');
    expect(gestures()).toEqual(DEFAULT_GESTURE_SETTINGS);
    expect(voice()).toEqual(DEFAULT_VOICE_SETTINGS);
    expect(texts()).toContain(t('evesense.voiceLab.resetDone'));
  });

  describe('home screen widget', () => {
    it('is offered only with the native module', async () => {
      await render();
      expect(view.root.findAll(node => node.props.testID === 'gesture-add-widget')).toHaveLength(0);
    });

    it('asks the launcher to pin it', async () => {
      jest.mocked(device.isDeviceModuleAvailable).mockReturnValue(true);
      const pin = jest.spyOn(device, 'pinCaptureWidget').mockResolvedValue(true);
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      await render();
      await press('gesture-add-widget');
      expect(pin).toHaveBeenCalled();
      expect(alert).not.toHaveBeenCalled();
    });

    it.each([
      ['refuses', () => Promise.resolve(false)],
      ['fails', () => Promise.reject(new Error('no launcher'))],
    ])('explains the manual way when the launcher %s', async (_label, outcome) => {
      jest.mocked(device.isDeviceModuleAvailable).mockReturnValue(true);
      jest.spyOn(device, 'pinCaptureWidget').mockImplementation(outcome);
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      await render();
      await press('gesture-add-widget');
      expect(alert).toHaveBeenCalledWith(t('evesense.widget.title'), t('evesense.widget.manual'));
    });
  });
});
