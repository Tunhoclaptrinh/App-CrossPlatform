import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { AppState } from 'react-native';
import { useNativeCapture } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/useNativeCapture';
import {
  createNativeRecordingPort,
  requestCapturePermission,
} from '@/services/evesense/nativeMedia';
import type { RecordingPort } from '@/services/evesense/recordingSession';

jest.mock('@/services/evesense/nativeMedia', () => ({
  requestCapturePermission: jest.fn(),
  createNativeRecordingPort: jest.fn(),
  removeOwnedMedia: jest.fn(async () => undefined),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ i18n: { language: 'vi' }, t: (key: string) => key }),
}));

let capture: ReturnType<typeof useNativeCapture>;
const onImage = jest.fn();
const onText = jest.fn();
function Harness({ visible }: { visible: boolean }) {
  capture = useNativeCapture(visible, 'test-draft', false, onImage, onText);
  return null;
}
let view: ReturnType<typeof TestRenderer.create>;
let listeners: Set<(state: 'active' | 'background') => void>;
let port: RecordingPort;
function state(next: 'active' | 'background') {
  AppState.currentState = next;
  for (const listener of [...listeners]) listener(next);
}
beforeEach(async () => {
  jest.clearAllMocks();
  listeners = new Set();
  AppState.currentState = 'active';
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_event, listener) => {
      listeners.add(listener);
      return {
        remove: () => {
          listeners.delete(listener);
        },
      };
    });
  port = {
    requestPermission: jest.fn(async () => undefined),
    start: jest.fn(async () => '/cache/evesense-test.m4a'),
    stop: jest.fn(async () => '/cache/evesense-test.m4a'),
    read: jest.fn(),
    removeOwned: jest.fn(async () => undefined),
    release: jest.fn(async () => undefined),
  };
  jest.mocked(createNativeRecordingPort).mockResolvedValue(port);
  jest.mocked(requestCapturePermission).mockResolvedValue(undefined);
  await act(async () => {
    view = TestRenderer.create(<Harness visible />);
  });
});
afterEach(async () => {
  await act(async () => view.unmount());
  jest.restoreAllMocks();
});

test('first microphone grant resumes the same foreground draft after the Android permission activity', async () => {
  let grant: () => void = () => undefined;
  jest.mocked(requestCapturePermission).mockImplementationOnce(
    () =>
      new Promise<void>(resolve => {
        grant = resolve;
      }),
  );
  let operation: Promise<void>;
  await act(async () => {
    operation = capture.toggleRecording();
    await Promise.resolve();
  });
  await act(async () => {
    state('background');
  });
  expect(port.start).not.toHaveBeenCalled();
  await act(async () => {
    state('active');
    grant();
    await operation!;
  });
  expect(port.start).toHaveBeenCalledTimes(1);
  expect(capture.phase).toBe('recording');
});
test('closing the draft while its permission prompt is pending never starts a recorder later', async () => {
  let grant: () => void = () => undefined;
  jest.mocked(requestCapturePermission).mockImplementationOnce(
    () =>
      new Promise<void>(resolve => {
        grant = resolve;
      }),
  );
  let operation: Promise<void>;
  await act(async () => {
    operation = capture.toggleRecording();
    await Promise.resolve();
  });
  await act(async () => {
    view.update(<Harness visible={false} />);
  });
  await act(async () => {
    grant();
    await operation!;
  });
  expect(createNativeRecordingPort).not.toHaveBeenCalled();
  expect(port.start).not.toHaveBeenCalled();
});
test('a real background transition stops active capture and discards its unfinished owned output', async () => {
  await act(async () => capture.toggleRecording());
  expect(capture.phase).toBe('recording');
  await act(async () => {
    state('background');
  });
  expect(port.stop).toHaveBeenCalledTimes(1);
  expect(port.removeOwned).toHaveBeenCalledWith('/cache/evesense-test.m4a');
  expect(capture.phase).toBe('idle');
  expect(capture.files).toEqual([]);
});

test('a late permission rejection from a closed draft cannot dispose the next draft recorder', async () => {
  let deny: () => void = () => undefined;
  jest.mocked(requestCapturePermission).mockImplementationOnce(
    () =>
      new Promise<void>((_resolve, reject) => {
        deny = () => reject(new Error('microphoneDenied'));
      }),
  );
  let previous: Promise<void>;
  await act(async () => {
    previous = capture.toggleRecording();
    await Promise.resolve();
  });
  await act(async () => {
    view.update(<Harness visible={false} />);
  });
  await act(async () => {
    view.update(<Harness visible />);
  });
  await act(async () => capture.toggleRecording());
  expect(capture.phase).toBe('recording');
  await act(async () => {
    deny();
    await previous!;
  });
  expect(port.stop).not.toHaveBeenCalled();
  expect(port.release).not.toHaveBeenCalled();
  expect(capture.phase).toBe('recording');
});
