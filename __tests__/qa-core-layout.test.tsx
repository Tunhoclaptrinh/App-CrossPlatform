/**
 * Two shared-component fixes found while checking screens on Android
 * (both need team sign-off as Core/Base changes):
 * - a button label is one line, so Android cannot wrap "Gửi thử" into "Gửi".
 * - a bottom sheet's scroll area shrinks to the sheet, so tall content
 *   (large text) scrolls to its last buttons instead of being cut off.
 */
import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppButton } from '@/components/common/AppButton';
import { AppBottomSheet } from '@/components/common/AppBottomSheet';
import { useAppStore } from '@/hooks/useAppStore';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
let view: TestRenderer.ReactTestRenderer;

beforeEach(() => {
  useAppStore.setState({ reduceMotion: true });
});
afterEach(() => {
  act(() => {
    view?.unmount();
  });
});

test('a button title renders on one line', async () => {
  await act(async () => {
    view = TestRenderer.create(<AppButton title="Gửi thử" onPress={jest.fn()} />);
  });
  const label = view.root.findAllByType(Text).find(node => node.props.children === 'Gửi thử')!;
  expect(label.props.numberOfLines).toBe(1);
});

test('an icon-only button has no text node to clip', async () => {
  await act(async () => {
    view = TestRenderer.create(<AppButton leftIcon={<Text>+</Text>} onPress={jest.fn()} accessibilityLabel="add" />);
  });
  expect(view.root.findAllByType(Text).filter(node => node.props.numberOfLines === 1)).toHaveLength(0);
});

test('the sheet scroll area may shrink below its content height', async () => {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <AppBottomSheet visible onClose={jest.fn()} title="Sửa kết nối">
          <Text>Nội dung dài</Text>
        </AppBottomSheet>
      </SafeAreaProvider>,
    );
  });
  const scroll = view.root.findByType(ScrollView);
  // The wrapper View around the ScrollView is what sits inside the max-height sheet.
  const wrapper = scroll.parent!;
  expect(StyleSheet.flatten(wrapper.props.style).flexShrink).toBe(1);
});
