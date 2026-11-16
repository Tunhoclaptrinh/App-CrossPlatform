import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';
import {
  AppMessageComposer,
  AppMessageBubble,
  AppAuthForm,
} from '@/components';

test.each([false, true])(
  'composer (compact=%s) blocks whitespace and busy submissions and trims valid content',
  async compact => {
    const onSend = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <AppMessageComposer
          compact={compact}
          value="   "
          onChangeText={jest.fn()}
          onSend={onSend}
        />,
      );
    });
    let button = renderer!.root.findByProps({ testID: 'message-send' });
    expect(button.props.disabled).toBe(true);
    await act(async () => {
      button.props.onPress();
    });
    expect(onSend).not.toHaveBeenCalled();
    await act(async () => {
      renderer!.update(
        <AppMessageComposer
          compact={compact}
          value=" Hi "
          onChangeText={jest.fn()}
          onSend={onSend}
        />,
      );
    });
    button = renderer!.root.findByProps({ testID: 'message-send' });
    await act(async () => {
      button.props.onPress();
    });
    expect(onSend).toHaveBeenCalledWith('Hi');
    await act(async () => {
      renderer!.update(
        <AppMessageComposer
          compact={compact}
          value="Hi"
          busy
          onChangeText={jest.fn()}
          onSend={onSend}
        />,
      );
    });
    expect(
      renderer!.root.findByProps({ testID: 'message-send' }).props.disabled,
    ).toBe(true);
    await act(async () => {
      renderer!.unmount();
    });
  },
);

test('recalled image bubble hides image and reactions and never opens its old attachment', async () => {
  const onImagePress = jest.fn();
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <AppMessageBubble
        message={{
          id: 'one',
          senderId: 'alice',
          type: 'image',
          imageUrl: 'https://example.com/photo.jpg',
          createdAt: 1,
          recalled: true,
          reactions: { bob: '❤️' },
        }}
        own
        timeLabel="10:30"
        onImagePress={onImagePress}
      />,
    );
  });
  const output = JSON.stringify(renderer!.toJSON());
  expect(output).not.toContain('https://example.com/photo.jpg');
  expect(output).not.toContain('❤️');
  expect(onImagePress).not.toHaveBeenCalled();
  await act(async () => {
    renderer!.unmount();
  });
});

test('registration form validates confirmation before invoking provider callback', async () => {
  const onSubmit = jest.fn();
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <AppAuthForm mode="register" onSubmit={onSubmit} />,
    );
  });
  const fields = renderer!.root.findAllByType(TextInput);
  await act(async () => {
    ['Alice', 'alice@example.com', '123456', 'different'].forEach(
      (value, index) => fields[index].props.onChangeText(value),
    );
  });
  await act(async () => {
    renderer!.root.findByProps({ testID: 'auth-submit' }).props.onPress();
  });
  expect(onSubmit).not.toHaveBeenCalled();
  await act(async () => {
    renderer!.root.findAllByType(TextInput)[3].props.onChangeText('123456');
  });
  await act(async () => {
    renderer!.root.findByProps({ testID: 'auth-submit' }).props.onPress();
  });
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({
      name: 'Alice',
      password: '123456',
      confirmation: '123456',
    }),
  );
  await act(async () => {
    renderer!.unmount();
  });
});

test('inbox item shows pill unread count, 99+ cap and typing state', async () => {
  const { AppInboxItem } = require('@/components');
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <AppInboxItem
        title="Bob"
        preview="Hi"
        timeLabel="10:30"
        unreadCount={120}
        online
        onPress={jest.fn()}
      />,
    );
  });
  expect(JSON.stringify(renderer!.toJSON())).toContain('99+');
  await act(async () => {
    renderer!.update(
      <AppInboxItem
        title="Bob"
        preview="Hi"
        timeLabel="10:30"
        typing
        onPress={jest.fn()}
      />,
    );
  });
  const output = JSON.stringify(renderer!.toJSON());
  expect(output).not.toContain('"Hi"');
  expect(output).not.toContain('inbox-unread-count');
  await act(async () => {
    renderer!.unmount();
  });
});

test('own bubble shows seen ticks only for sent, non-recalled messages', async () => {
  const message = {
    id: 'm',
    senderId: 'a',
    type: 'text' as const,
    text: 'yo',
    createdAt: 1,
    recalled: false,
  };
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <AppMessageBubble message={message} own timeLabel="1" status="seen" />,
    );
  });
  expect(
    renderer!.root.findAllByProps({ testID: 'message-status-seen' }).length,
  ).toBeGreaterThan(0);
  await act(async () => {
    renderer!.update(
      <AppMessageBubble
        message={{ ...message, recalled: true }}
        own
        timeLabel="1"
        status="seen"
      />,
    );
  });
  expect(
    renderer!.root.findAllByProps({ testID: 'message-status-seen' }),
  ).toHaveLength(0);
  await act(async () => {
    renderer!.unmount();
  });
});
