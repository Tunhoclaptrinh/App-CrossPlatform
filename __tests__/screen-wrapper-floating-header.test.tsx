import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { ScreenWrapper } from '@/components';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

async function render(floatingHeader: boolean) {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ScreenWrapper
          scrollable
          floatingHeader={floatingHeader}
          header={<View testID="screen-header" />}
        >
          <Text testID="screen-body">Body</Text>
        </ScreenWrapper>
      </SafeAreaProvider>,
    );
  });
  return renderer;
}

/** Document order of the header and body host nodes. */
function order(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root
    .findAll(
      node =>
        typeof node.type === 'string' &&
        ['screen-header', 'screen-body'].includes(node.props.testID),
    )
    .map(node => node.props.testID as string);
}

describe('ScreenWrapper floatingHeader', () => {
  test('default keeps the classic stacked header before the content', async () => {
    const renderer = await render(false);
    expect(order(renderer)).toEqual(['screen-header', 'screen-body']);
  });

  test('floating header renders after the content so it paints above it', async () => {
    const renderer = await render(true);
    expect(order(renderer)).toEqual(['screen-body', 'screen-header']);
  });

  test('content is padded below the measured floating header', async () => {
    const renderer = await render(true);
    const measured = renderer.root
      .findAll(
        node =>
          typeof node.props.onLayout === 'function' &&
          node.findAll(child => child.props.testID === 'screen-header').length > 0,
      )
      .pop()!;
    await act(async () => {
      measured.props.onLayout({
        nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 100 } },
      });
    });
    const scroll = renderer.root.findAll(
      node =>
        node.props.contentContainerStyle !== undefined &&
        node.props.horizontal !== true,
    )[0];
    const styles = [scroll.props.contentContainerStyle].flat(3) as Array<
      { paddingTop?: number } | undefined
    >;
    const paddingTop = styles.reduce<number>(
      (value, style) => (style?.paddingTop !== undefined ? style.paddingTop : value),
      0,
    );
    expect(paddingTop).toBe(112);
  });
});
