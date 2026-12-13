import React from 'react';
import { Animated, Modal, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { HandsFreeSheet } from '@/screens/EveSenseHome/components/HandsFree/HandsFreeSheet';
import type { useSmartSpeaker, SpeakerPhase } from '@/screens/EveSenseHome/components/HandsFree/useSmartSpeaker';

let mockVoice: ReturnType<typeof useSmartSpeaker>;
jest.mock('@/screens/EveSenseHome/components/HandsFree/useSmartSpeaker', () => ({ useSmartSpeaker: () => mockVoice }));

let view: TestRenderer.ReactTestRenderer;
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } };
const render = (visible = true) => <SafeAreaProvider initialMetrics={metrics}><HandsFreeSheet visible={visible} offline onClose={jest.fn()} onReview={jest.fn()} reply="Phản hồi trước" /></SafeAreaProvider>;
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
const text = () => view.root.findAllByType(Text).map(node => React.Children.toArray(node.props.children).join(''));
const press = async (id: string) => { await act(async () => nodes(id).find(node => typeof node.props.onPress === 'function')!.props.onPress()); };
beforeEach(async () => {
  jest.useFakeTimers();
  await i18n.changeLanguage('vi');
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', reduceMotion: true });
  mockVoice = { phase: 'waiting', text: '', message: '', pending: undefined, listening: false, paused: false, error: '',
    wake: jest.fn(), pause: jest.fn(), review: jest.fn(), examples: jest.fn(), close: jest.fn() };
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test.each<SpeakerPhase>(['waiting', 'listening', 'understanding', 'speaking'])('renders the %s state and keeps Stop/Resume/Close/Review', async phase => {
  mockVoice.phase = phase;
  mockVoice.listening = phase === 'listening';
  await act(async () => { view = TestRenderer.create(render()); });
  expect(nodes('hands-free-phase')[0].props.children).toBe(i18n.t(`evesense.speaker.states.${phase}`));
  expect(text()).toContain('Dừng nghe');
  expect(text()).toContain('Nghe tiếp');
  expect(text()).toContain('Xem lại và gửi');
  expect(nodes('hands-free-close').length).toBeGreaterThan(0);
  expect(nodes('hands-free-reply').length).toBeGreaterThan(0);
  expect(Boolean(nodes('hands-free-listening').length)).toBe(phase === 'listening');
});

test('the circle wakes, Stop/Resume and examples retain their controls, Android Back closes', async () => {
  await act(async () => { view = TestRenderer.create(render()); });
  await press('hands-free-wake'); expect(mockVoice.wake).toHaveBeenCalledTimes(1);
  await press('hands-free-stop'); expect(mockVoice.pause).toHaveBeenCalledTimes(1);
  await press('hands-free-resume'); expect(mockVoice.wake).toHaveBeenCalledTimes(2);
  await press('hands-free-examples'); expect(mockVoice.examples).toHaveBeenCalledTimes(1);
  await act(async () => view.root.findByType(Modal).props.onRequestClose());
  expect(mockVoice.close).toHaveBeenCalledTimes(1);
});

test('Reduce Motion disables the pulse and modal animation while the mic indicator remains', async () => {
  mockVoice.phase = 'listening'; mockVoice.listening = true;
  const loop = jest.spyOn(Animated, 'loop');
  await act(async () => { view = TestRenderer.create(render()); });
  expect(loop).not.toHaveBeenCalled();
  expect(view.root.findByType(Modal).props.animationType).toBe('none');
  expect(nodes('hands-free-listening').length).toBeGreaterThan(0);
});

test('the pulse starts only when listening, and stops when the sheet hides', async () => {
  useAppStore.setState({ reduceMotion: false });
  mockVoice.phase = 'listening'; mockVoice.listening = true;
  const start = jest.fn(); const stop = jest.fn();
  jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop, reset: jest.fn() });
  await act(async () => { view = TestRenderer.create(render()); });
  expect(start).toHaveBeenCalledTimes(1);
  await act(async () => view.update(render(false)));
  expect(stop).toHaveBeenCalled();
});

test('English labels and the on-screen read-back are accessible', async () => {
  await i18n.changeLanguage('en');
  mockVoice.phase = 'speaking'; mockVoice.message = 'Expense 45,000. Send?'; mockVoice.text = 'expense 45 thousand for lunch';
  await act(async () => { view = TestRenderer.create(render()); });
  expect(text()).toContain('Speaking');
  expect(text()).toContain('Stop listening');
  expect(text()).toContain('Show example commands');
  expect(nodes('hands-free-prompt')[0].props.accessibilityLiveRegion).toBe('polite');
  expect(nodes('hands-free-prompt')[0].props.children).toBe(mockVoice.message);
  expect(nodes('hands-free-wake').find(node => typeof node.props.onPress === 'function')!.props.disabled).toBe(true);
});
