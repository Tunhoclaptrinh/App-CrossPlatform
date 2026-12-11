import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';

type Reminders = typeof import('@/services/device/reminders');

const later = () => Date.now() + 60_000;
const reminder = () => ({ id: 'r1', title: 'Gọi lại', body: 'Cho anh Nam', at: later() });

function reminderNative() {
  return {
    schedule: jest.fn().mockResolvedValue('scheduled'),
    cancel: jest.fn().mockResolvedValue(null),
    getAll: jest.fn().mockResolvedValue([]),
  };
}

function loadReminders(
  os: string,
  module: ReturnType<typeof reminderNative>,
  version = 34,
  permission = 'granted',
) {
  // react-native resolves its exports lazily, so reset the registry instead of isolating it.
  jest.resetModules();
  const rn = require('react-native');
  Object.defineProperty(rn.Platform, 'OS', { configurable: true, get: () => os });
  Object.defineProperty(rn.Platform, 'Version', { configurable: true, get: () => version });
  const request = jest.spyOn(rn.PermissionsAndroid, 'request').mockResolvedValue(permission);
  rn.NativeModules.EveSenseReminders = module;
  const reminders: Reminders = require('@/services/device/reminders');
  return { reminders, request };
}

// Runs first: the reminder tests below reset the module registry.
test('shared content waits for ready and is delivered exactly once', async () => {
  const rn = require('react-native');
  Object.defineProperty(rn.Platform, 'OS', { configurable: true, get: () => 'android' });
  const queue = [
    { text: 'https://example.com', files: [] },
    { text: '', files: [{ uri: 'file:///c/a.pdf', mimeType: 'application/pdf', name: 'a.pdf' }] },
  ];
  const module = {
    consumeShares: jest.fn(() => Promise.resolve(queue.splice(0))),
    addListener: jest.fn(),
    removeListeners: jest.fn(),
  };
  rn.NativeModules.EveSenseShare = module;
  const resume: Array<(state: string) => void> = [];
  jest.spyOn(rn.AppState, 'addEventListener').mockImplementation((...args: unknown[]) => {
    resume.push(args[1] as (state: string) => void);
    return { remove: jest.fn() };
  });
  const { useSharedContent } = require('@/services/device/shareIn');
  const onShared = jest.fn();
  function Probe({ ready }: { ready: boolean }) {
    useSharedContent(onShared, ready);
    return null;
  }
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(<Probe ready={false} />);
  });
  expect(module.consumeShares).not.toHaveBeenCalled();
  await act(async () => tree.update(<Probe ready />));
  expect(onShared.mock.calls.map(call => call[0])).toEqual([
    { text: 'https://example.com', files: [] },
    { text: undefined, files: [expect.objectContaining({ name: 'a.pdf' })] },
  ]);
  await act(async () => resume.forEach(listener => listener('active')));
  expect(onShared).toHaveBeenCalledTimes(2);
  await act(async () => tree.unmount());
});

test('asks for the notification permission on Android 13+, then schedules', async () => {
  const native = reminderNative();
  const { reminders, request } = loadReminders('android', native);
  expect(reminders.remindersSupported()).toBe(true);
  const item = reminder();
  await expect(reminders.scheduleReminder(item)).resolves.toBe('scheduled');
  expect(request).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS');
  expect(native.schedule).toHaveBeenCalledWith('r1', 'Gọi lại', 'Cho anh Nam', item.at);
  await reminders.cancelReminder('r1');
  expect(native.cancel).toHaveBeenCalledWith('r1');
});

test('a refused permission or a past time schedules nothing', async () => {
  const native = reminderNative();
  const { reminders, request } = loadReminders('android', native, 34, 'denied');
  await expect(reminders.scheduleReminder({ ...reminder(), at: 1 })).resolves.toBe('past');
  expect(request).not.toHaveBeenCalled();
  await expect(reminders.scheduleReminder(reminder())).resolves.toBe('denied');
  expect(native.schedule).not.toHaveBeenCalled();
});

test('older Android does not prompt; a native failure does not throw', async () => {
  const native = reminderNative();
  native.schedule.mockRejectedValue(new Error('too many alarms'));
  const { reminders, request } = loadReminders('android', native, 30);
  await expect(reminders.scheduleReminder(reminder())).resolves.toBe('unsupported');
  expect(request).not.toHaveBeenCalled();
});

test('iOS reports unsupported without touching native code', async () => {
  const native = reminderNative();
  const { reminders } = loadReminders('ios', native);
  expect(reminders.remindersSupported()).toBe(false);
  await expect(reminders.scheduleReminder(reminder())).resolves.toBe('unsupported');
  await expect(reminders.getReminders()).resolves.toEqual([]);
  await reminders.cancelReminder('r1');
  expect(native.cancel).not.toHaveBeenCalled();
});

test('the native share limit matches the JS payload limit', () => {
  const { readFileSync } = require('fs');
  const kotlin: string = readFileSync(
    'android/app/src/main/java/com/reactnative/evesense/ShareInbox.kt',
    'utf8',
  );
  const { MAX_WEBHOOK_BYTES } = require('@/services/evesense/payloadLimits');
  const bytes = kotlin.match(/MAX_SHARE_BYTES = (\d+) \* 1024 \* 1024/);
  expect(Number(bytes?.[1]) * 1024 * 1024).toBe(MAX_WEBHOOK_BYTES);
});
