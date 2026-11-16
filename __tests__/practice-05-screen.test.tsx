import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConversationScreen } from '@/screens/Chat/ConversationScreen';
import { AppMessageComposer } from '@/components/common/AppMessageComposer';
import { mediaService, MediaError } from '@/services/media';
import type { ConversationScreenProps } from '@/features/practiceChat/types';

let mockFocused = true;
const mockRuntime = {
  chat: {
    subscribeLatest: jest.fn((_id, onData) => {
      onData([]);
      return jest.fn();
    }),
    subscribeTyping: jest.fn(() => jest.fn()),
    subscribeReadStatus: jest.fn(() => jest.fn()),
    startActivity: jest.fn(() => ({
      changed: jest.fn(async () => {}),
      clearTyping: jest.fn(async () => {}),
      stop: jest.fn(async () => {}),
    })),
    markRead: jest.fn(async () => {}),
    sendMessage: jest.fn(async () => {}),
  },
};
jest.mock('@/features/practiceChat/runtime', () => ({
  useChatRuntime: () => mockRuntime,
}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useIsFocused: () => mockFocused,
}));

test('denied location remains visible after focus resumes and never sends a fabricated position', async () => {
  const previousState = AppState.currentState;
  AppState.currentState = 'active';
  const denied = jest
    .spyOn(mediaService, 'getCurrentLocation')
    .mockRejectedValue(new MediaError('permission-denied', 'denied'));
  const props = {
    route: {
      key: 'chat',
      name: 'Conversation',
      params: { convId: 'direct', peerId: 'bob', name: 'Bob' },
    },
    navigation: { goBack: jest.fn() },
  } as unknown as ConversationScreenProps;
  const metrics = {
    frame: { x: 0, y: 0, width: 360, height: 800 },
    insets: { top: 0, left: 0, right: 0, bottom: 0 },
  };
  const view = () => (
    <SafeAreaProvider initialMetrics={metrics}>
      <ConversationScreen {...props} />
    </SafeAreaProvider>
  );
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  try {
    await act(async () => {
      renderer = ReactTestRenderer.create(view());
    });
    await act(async () => {
      await renderer!.root
        .findByType(AppMessageComposer)
        .props.onLocationPress();
    });
    const error = renderer!.root.findByType(AppMessageComposer).props.error;
    expect(error).toBeTruthy();
    expect(mockRuntime.chat.sendMessage).not.toHaveBeenCalled();
    mockFocused = false;
    await act(async () => {
      renderer!.update(view());
    });
    mockFocused = true;
    await act(async () => {
      renderer!.update(view());
    });
    expect(renderer!.root.findByType(AppMessageComposer).props.error).toBe(
      error,
    );
  } finally {
    await act(async () => {
      renderer?.unmount();
    });
    denied.mockRestore();
    AppState.currentState = previousState;
    mockFocused = true;
  }
});
