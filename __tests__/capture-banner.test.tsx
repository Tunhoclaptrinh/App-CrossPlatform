import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { Camera } from 'lucide-react-native';
import { BannerStage, TIP_DELAY_MS, TIP_INTERVAL_MS } from '../src/screens/EveSenseHome/components/CaptureHero/BannerStage';
import { createHeroStyles } from '../src/screens/EveSenseHome/components/CaptureHero/styles';
import { Colors, RadiusPresets } from '../src/constants';

const styles = createHeroStyles('#2563EB', Colors.light, false, RadiusPresets.smooth, 'md');
const item = (id: string) => ({ id, icon: Camera, title: `title-${id}`, text: 'text', cta: 'go', onPress: jest.fn() });
const render = (props: Partial<React.ComponentProps<typeof BannerStage>>) => (
  <BannerStage tips={[item('a'), item('b')]} rotate restartKey="auto" animate styles={styles} {...props}>
    <Text>greeting</Text>
  </BannerStage>
);

describe('capture banner', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const mount = async (element: React.ReactElement) => {
    let view!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => { view = ReactTestRenderer.create(element); });
    return view;
  };
  const text = (view: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(view.toJSON());
  const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });

  it('greets first, then rotates tips while idle', async () => {
    const view = await mount(render({}));
    expect(text(view)).toContain('greeting');
    await wait(TIP_DELAY_MS);
    expect(text(view)).toContain('title-a');
    await wait(TIP_INTERVAL_MS);
    expect(text(view)).toContain('title-b');
    await act(async () => view.update(render({ rotate: false })));
    expect(text(view)).toContain('greeting');
    await act(async () => view.unmount());
  });

  it('keeps an actionable notice instead of tips, and stays still when motion is reduced', async () => {
    const noticed = await mount(render({ notice: item('connect') }));
    await wait(TIP_DELAY_MS + TIP_INTERVAL_MS);
    expect(text(noticed)).toContain('title-connect');
    expect(text(noticed)).not.toContain('title-a');
    const still = await mount(render({ animate: false }));
    await wait(TIP_DELAY_MS * 3);
    expect(text(still)).toContain('greeting');
    await act(async () => { noticed.unmount(); still.unmount(); });
  });
});
