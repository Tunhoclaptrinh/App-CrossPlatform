import { createChatRuntime } from '@/features/practiceChat/runtime';
import { emulatorChatConfig } from '@/features/practiceChat/config';
import {
  createFirebaseClient,
  createAuthService,
  createChatService,
  createPresenceService,
} from '@/services/firebase';
import { goOffline, goOnline } from 'firebase/database';

jest.mock('@/services/firebase', () => ({
  createFirebaseClient: jest.fn(),
  createAuthService: jest.fn(),
  createChatService: jest.fn(),
  createPresenceService: jest.fn(),
}));
jest.mock('firebase/database', () => ({
  goOffline: jest.fn(),
  goOnline: jest.fn(),
}));

test('logout completes even when an offline presence cleanup never acknowledges', async () => {
  jest.useFakeTimers();
  const signOut = jest.fn(async () => {});
  const signIn = jest.fn(async () => ({}));
  const blockedCleanup = jest.fn(() => new Promise<void>(() => {}));
  jest
    .mocked(createFirebaseClient)
    .mockReturnValue({
      database: {},
      dispose: jest.fn(async () => {}),
    } as unknown as ReturnType<typeof createFirebaseClient>);
  jest
    .mocked(createAuthService)
    .mockReturnValue({ signOut, signIn } as unknown as ReturnType<
      typeof createAuthService
    >);
  jest
    .mocked(createChatService)
    .mockReturnValue({} as ReturnType<typeof createChatService>);
  jest
    .mocked(createPresenceService)
    .mockReturnValue({
      start: jest.fn(() => blockedCleanup),
    } as unknown as ReturnType<typeof createPresenceService>);
  try {
    const runtime = createChatRuntime(emulatorChatConfig());
    runtime.startPresence(jest.fn());
    await Promise.resolve();
    const completion = runtime.signOut();
    await jest.advanceTimersByTimeAsync(1501);
    await completion;
    expect(blockedCleanup).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(goOffline).toHaveBeenCalledTimes(1);
    expect(goOnline).not.toHaveBeenCalled();
    await runtime.auth.signIn('alice@example.com', 'fixture-password');
    expect(goOnline).toHaveBeenCalledTimes(1);
    expect(jest.mocked(goOffline).mock.invocationCallOrder[0]).toBeLessThan(
      signOut.mock.invocationCallOrder[0],
    );
  } finally {
    jest.useRealTimers();
  }
});
