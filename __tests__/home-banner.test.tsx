import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { CircleCheck, CloudOff } from 'lucide-react-native';
import i18n from '@/i18n';
import type { AutomationConnection } from '@/types/evesense';
import {
  HOME_TIP_ICONS,
  homeNoticeId,
  homeSetup,
  homeTipIds,
  useHomeBanner,
  type HomeBannerActions,
} from '@/screens/EveSenseHome/useHomeBanner';

const connection = (id: string, provider: AutomationConnection['provider'], name = id): AutomationConnection => ({
  id,
  name,
  provider,
  webhookUrl: `https://example.com/${id}`,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});
const make = connection('m', 'make', 'Bookkeeping');
const phone = connection('p', 'device');
const justSent = { destination: 'Bookkeeping', name: 'Lunch', at: new Date(2026, 11, 20, 9, 5) };

describe('homeSetup', () => {
  it('needs a connection only when captures should go out', () => {
    expect(homeSetup([], 'hybrid_auto')).toEqual({ connection: undefined, local: false, needsConnection: true });
    expect(homeSetup([phone], 'hybrid_auto').needsConnection).toBe(true);
    expect(homeSetup([], 'edge_local')).toEqual({ connection: undefined, local: true, needsConnection: false });
  });

  it('describes the connection in use', () => {
    expect(homeSetup([phone, make], 'hybrid_auto')).toEqual({ connection: make, local: false, needsConnection: false });
  });
});

describe('homeNoticeId', () => {
  it('asks for setup first', () => {
    expect(homeNoticeId(true, 3, justSent)).toBe('connect');
  });

  it('then warns about unsent captures', () => {
    expect(homeNoticeId(false, 1, justSent)).toBe('unsent');
  });

  it('then confirms the last send', () => {
    expect(homeNoticeId(false, 0, justSent)).toBe('sent');
  });

  it('is quiet otherwise', () => {
    expect(homeNoticeId(false, 0)).toBeUndefined();
  });
});

describe('homeTipIds', () => {
  it('lists the core tips', () => {
    expect(homeTipIds({ widget: false, edgeHandle: false })).toEqual([
      'shake', 'doubleTap', 'hold', 'lock', 'offline', 'look', 'guide',
    ]);
  });

  it('adds the widget and edge tips where they exist', () => {
    expect(homeTipIds({ widget: true, edgeHandle: true })).toEqual([
      'shake', 'doubleTap', 'hold', 'lock', 'widget', 'edge', 'offline', 'look', 'guide',
    ]);
    expect(homeTipIds({ widget: false, edgeHandle: true })).toContain('edge');
    expect(homeTipIds({ widget: true, edgeHandle: false })).not.toContain('edge');
  });

  it('has an icon for every tip', () => {
    homeTipIds({ widget: true, edgeHandle: true }).forEach(id => expect(HOME_TIP_ICONS[id]).toBeDefined());
  });
});

describe('useHomeBanner', () => {
  type Props = Parameters<typeof useHomeBanner>[0];
  let banner: ReturnType<typeof useHomeBanner>;
  let actions: { [K in keyof HomeBannerActions]: jest.Mock };
  let view: TestRenderer.ReactTestRenderer;
  const Probe = (props: Props) => {
    banner = useHomeBanner(props);
    return null;
  };
  const render = (props: Partial<Props> = {}) => {
    act(() => {
      view = TestRenderer.create(
        <Probe connections={[make]} routingMode="hybrid_auto" unsent={0} widget={false} edgeHandle={false} actions={actions} {...props} />,
      );
    });
  };

  beforeAll(async () => {
    await i18n.changeLanguage('en');
  });
  beforeEach(() => {
    actions = {
      openConnections: jest.fn(),
      openActivity: jest.fn(),
      openGestures: jest.fn(),
      openAppearance: jest.fn(),
      startHandsFree: jest.fn(),
      pinWidget: jest.fn(),
      reopenGuide: jest.fn(),
      clearJustSent: jest.fn(),
    };
  });
  afterEach(() => act(() => view.unmount()));

  it('names the connection in use without a notice', () => {
    render();
    expect(banner.destinationLabel).toBe('Bookkeeping');
    expect(banner.needsConnection).toBe(false);
    expect(banner.notice).toBeUndefined();
  });

  it('says captures stay on the phone in on-device mode', () => {
    render({ connections: [], routingMode: 'edge_local' });
    expect(banner.destinationLabel).toBe(i18n.t('evesense.router.localDestination'));
  });

  it('asks to connect when nothing receives captures', () => {
    render({ connections: [], unsent: 2 });
    expect(banner.destinationLabel).toBe(i18n.t('evesense.home.noCloud'));
    expect(banner.notice).toMatchObject({
      id: 'connect',
      icon: CloudOff,
      title: i18n.t('evesense.banner.connectTitle'),
      cta: i18n.t('evesense.router.connect'),
    });
    banner.notice!.onPress();
    expect(actions.openConnections).toHaveBeenCalled();
  });

  it('counts unsent captures and opens Activity', () => {
    render({ unsent: 3 });
    expect(banner.notice).toMatchObject({ id: 'unsent', title: i18n.t('evesense.banner.unsentTitle', { count: 3 }) });
    banner.notice!.onPress();
    expect(actions.openActivity).toHaveBeenCalled();
  });

  it('confirms the last send and clears it when opened', () => {
    render({ justSent });
    expect(banner.notice).toMatchObject({
      id: 'sent',
      icon: CircleCheck,
      title: i18n.t('evesense.banner.sentTitle', { destination: 'Bookkeeping' }),
    });
    expect(banner.notice!.text).toContain('Lunch');
    banner.notice!.onPress();
    expect(actions.clearJustSent).toHaveBeenCalled();
    expect(actions.openActivity).toHaveBeenCalled();
  });

  it('writes the send time in 24-hour Vietnamese style', async () => {
    await act(async () => {
      await i18n.changeLanguage('vi');
    });
    render({ justSent });
    expect(banner.notice!.text).toContain('09:05');
    await act(async () => {
      await i18n.changeLanguage('en');
    });
  });

  it('builds translated tips that lead to their screens', () => {
    render({ widget: true, edgeHandle: true });
    expect(banner.tips.map(tip => tip.id)).toEqual(homeTipIds({ widget: true, edgeHandle: true }));
    banner.tips.forEach(tip => {
      expect(tip.title).toBe(i18n.t(`evesense.banner.tips.${tip.id}.title`));
      expect(tip.cta).toBeTruthy();
    });
    const press = (id: string) => banner.tips.find(tip => tip.id === id)!.onPress();
    ['shake', 'doubleTap', 'hold'].forEach(press);
    expect(actions.openGestures).toHaveBeenCalledTimes(3);
    press('lock');
    expect(actions.startHandsFree).toHaveBeenCalled();
    press('widget');
    expect(actions.pinWidget).toHaveBeenCalled();
    press('edge');
    press('look');
    expect(actions.openAppearance).toHaveBeenCalledTimes(2);
    press('offline');
    expect(actions.openActivity).toHaveBeenCalled();
    press('guide');
    expect(actions.reopenGuide).toHaveBeenCalled();
  });
});
