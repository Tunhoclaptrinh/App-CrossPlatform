import React from 'react';
import { DeviceEventEmitter } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useCaptureHistory } from '@/screens/EveSenseHome/useCaptureHistory';
import { offlineQueue, OUTBOX_CHANGED_EVENT } from '@/services/evesense/offlineQueue';
import { dispatchHistory, HISTORY_CHANGED_EVENT } from '@/services/evesense/dispatchHistory';

const mockFocusCallbacks: Array<() => void> = [];
jest.mock('@react-navigation/native', () => {
  const ReactActual = jest.requireActual('react');
  return {
    ...jest.requireActual('@react-navigation/native'),
    useFocusEffect: (callback: () => void) => {
      ReactActual.useEffect(() => {
        mockFocusCallbacks.push(callback);
        callback();
      }, [callback]);
    },
  };
});

type History = ReturnType<typeof useCaptureHistory>;
let latest: History;
const Probe = () => {
  latest = useCaptureHistory();
  return null;
};

const queued = [{ id: 'q1' }] as unknown as Awaited<ReturnType<typeof offlineQueue.getQueue>>;
const sent = [{ id: 's1' }] as unknown as Awaited<ReturnType<typeof dispatchHistory.read>>;
let view: TestRenderer.ReactTestRenderer;
let getQueue: jest.SpyInstance;
let read: jest.SpyInstance;

const mount = async () => {
  await act(async () => {
    view = TestRenderer.create(<Probe />);
  });
};

beforeEach(() => {
  mockFocusCallbacks.length = 0;
  getQueue = jest.spyOn(offlineQueue, 'getQueue').mockResolvedValue(queued);
  read = jest.spyOn(dispatchHistory, 'read').mockResolvedValue(sent);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
});

it('loads waiting and sent captures when the screen gains focus', async () => {
  await mount();
  expect(latest.localEvents).toBe(queued);
  expect(latest.sentEntries).toBe(sent);
  expect(latest.historyError).toBe(false);
});

it('starts empty before anything loads', () => {
  getQueue.mockReturnValue(new Promise(() => undefined));
  act(() => {
    view = TestRenderer.create(<Probe />);
  });
  expect(latest).toMatchObject({ localEvents: [], sentEntries: [], historyError: false });
});

it('reloads when focus returns', async () => {
  await mount();
  await act(async () => {
    mockFocusCallbacks[0]();
  });
  expect(getQueue).toHaveBeenCalledTimes(2);
});

it.each([
  ['the outbox', OUTBOX_CHANGED_EVENT],
  ['the sent history', HISTORY_CHANGED_EVENT],
])('reloads when %s changes', async (_name, event) => {
  await mount();
  const fresh = [{ id: 'q2' }] as unknown as typeof queued;
  getQueue.mockResolvedValue(fresh);
  await act(async () => {
    DeviceEventEmitter.emit(event);
  });
  expect(latest.localEvents).toBe(fresh);
});

it('stops listening when unmounted', async () => {
  await mount();
  act(() => view.unmount());
  getQueue.mockClear();
  DeviceEventEmitter.emit(OUTBOX_CHANGED_EVENT);
  DeviceEventEmitter.emit(HISTORY_CHANGED_EVENT);
  expect(getQueue).not.toHaveBeenCalled();
});

it('flags an unreadable outbox but still loads sent captures', async () => {
  getQueue.mockRejectedValue(new Error('disk'));
  await mount();
  expect(latest.historyError).toBe(true);
  expect(latest.localEvents).toEqual([]);
  expect(latest.sentEntries).toBe(sent);
});

it('clears the error once the outbox reads again', async () => {
  getQueue.mockRejectedValueOnce(new Error('disk'));
  await mount();
  expect(latest.historyError).toBe(true);
  await act(async () => {
    await latest.refreshHistory();
  });
  expect(latest.historyError).toBe(false);
  expect(latest.localEvents).toBe(queued);
});

it('shows no sent captures when the journal cannot be read', async () => {
  read.mockRejectedValue(new Error('corrupt'));
  await mount();
  expect(latest.sentEntries).toEqual([]);
  expect(latest.historyError).toBe(false);
});
