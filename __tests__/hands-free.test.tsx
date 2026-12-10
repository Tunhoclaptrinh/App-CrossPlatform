import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { parseVoiceCommand, SILENCE_LIMIT_MS, useHandsFree } from '../src/screens/EveSenseHome/components/HandsFree/useHandsFree';
import { createNativeDictation } from '../src/services/evesense/nativeMedia';

jest.mock('../src/services/evesense/nativeMedia', () => ({ createNativeDictation: jest.fn() }));
const factory = createNativeDictation as jest.Mock;
type Callbacks = Parameters<typeof createNativeDictation>[0];

describe('hands-free listening', () => {
  let sessions: Array<{ options: Callbacks; dispose: jest.Mock }>;
  let voice: ReturnType<typeof useHandsFree>;
  const onCommand = jest.fn();
  const Probe = ({ active }: { active: boolean }) => {
    voice = useHandsFree({ active, offline: false, locale: 'vi-VN', onCommand });
    return null;
  };
  const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });
  const say = async (text: string) => {
    const { options } = sessions[sessions.length - 1];
    await act(async () => { options.onText(text); options.onStop(); });
    await wait(1000);
  };

  beforeEach(() => {
    jest.useFakeTimers();
    sessions = [];
    onCommand.mockClear();
    factory.mockImplementation(async (options: Callbacks) => {
      const session = { options, dispose: jest.fn() };
      sessions.push(session);
      return { start: jest.fn(async () => options.onReady()), stop: jest.fn(), dispose: session.dispose };
    });
  });
  afterEach(() => jest.useRealTimers());

  it('only treats a whole utterance as a command', () => {
    expect(parseVoiceCommand(' Gửi đi. ')).toBe('review');
    expect(parseVoiceCommand('huỷ')).toBe('discard');
    expect(parseVoiceCommand('gửi tiền mẹ 200 nghìn')).toBeUndefined();
  });

  it('restarts after each utterance, collects text and never sends by itself', async () => {
    let view!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => { view = ReactTestRenderer.create(<Probe active />); });
    await say('cà phê');
    await say('bốn mươi lăm nghìn');
    expect(sessions).toHaveLength(3);
    expect(voice.transcript).toBe('cà phê bốn mươi lăm nghìn');
    expect(onCommand).not.toHaveBeenCalled();
    await say('gửi');
    expect(onCommand).toHaveBeenCalledWith('review', 'cà phê bốn mươi lăm nghìn');
    await act(async () => view.unmount());
    expect(sessions.every(session => session.dispose.mock.calls.length > 0)).toBe(true);
  });

  it('stops after silence and on a recognizer error', async () => {
    let view!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => { view = ReactTestRenderer.create(<Probe active />); });
    await wait(SILENCE_LIMIT_MS);
    expect(voice.paused).toBe(true);
    await act(async () => voice.resume());
    await act(async () => sessions[sessions.length - 1].options.onError(new Error('microphoneDenied')));
    expect(voice).toMatchObject({ paused: true, error: 'microphoneDenied' });
    await act(async () => view.unmount());
  });
});
