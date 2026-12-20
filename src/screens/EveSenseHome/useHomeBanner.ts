import { useTranslation } from 'react-i18next';
import {
  Camera,
  CircleCheck,
  CloudOff,
  Hand,
  HelpCircle,
  LayoutGrid,
  Lock,
  PanelRightOpen,
  Palette,
  Vibrate,
  type LucideIcon,
} from 'lucide-react-native';
import type { AutomationConnection, RoutingMode } from '@/types/evesense';
import { defaultConnection } from './captureDestination';
import { localeTag } from '@/utils/localeTag';

export type HomeTipId =
  | 'shake'
  | 'doubleTap'
  | 'hold'
  | 'lock'
  | 'widget'
  | 'edge'
  | 'offline'
  | 'look'
  | 'guide';

export type HomeNoticeId = 'connect' | 'unsent' | 'sent';

export interface HomeBannerItem {
  id: string;
  icon: LucideIcon;
  title: string;
  text: string;
  cta: string;
  onPress: () => void;
}

export interface JustSent {
  destination: string;
  name: string;
  at: Date;
}

/**
 * Home describes the global setup, independently of the last capture's
 * destination: on the phone, a connection, or a missing connection.
 */
export function homeSetup(connections: AutomationConnection[], routingMode: RoutingMode) {
  const connection = defaultConnection(connections);
  const local = routingMode === 'edge_local';
  return { connection, local, needsConnection: !connection && !local };
}

/** Missing setup first, then captures that need the user, then the last send. */
export function homeNoticeId(
  needsConnection: boolean,
  unsent: number,
  justSent?: JustSent,
): HomeNoticeId | undefined {
  if (needsConnection) return 'connect';
  if (unsent > 0) return 'unsent';
  return justSent ? 'sent' : undefined;
}

/** Only features that exist on this phone are advertised, in this order. */
export function homeTipIds({ widget, edgeHandle }: { widget: boolean; edgeHandle: boolean }): HomeTipId[] {
  return [
    'shake',
    'doubleTap',
    'hold',
    'lock',
    ...(widget ? (['widget'] as const) : []),
    ...(edgeHandle ? (['edge'] as const) : []),
    'offline',
    'look',
    'guide',
  ];
}

export const HOME_TIP_ICONS: Record<HomeTipId, LucideIcon> = {
  shake: Vibrate,
  doubleTap: Camera,
  hold: Hand,
  lock: Lock,
  widget: LayoutGrid,
  edge: PanelRightOpen,
  offline: CloudOff,
  look: Palette,
  guide: HelpCircle,
};

/** Where each notice and tip leads. */
export interface HomeBannerActions {
  openConnections: () => void;
  openActivity: () => void;
  openGestures: () => void;
  openAppearance: () => void;
  startHandsFree: () => void;
  pinWidget: () => void;
  reopenGuide: () => void;
  clearJustSent: () => void;
}

/** The banner at the top of Home: one notice when something needs attention, plus rotating tips. */
export function useHomeBanner({
  connections,
  routingMode,
  unsent,
  justSent,
  widget,
  edgeHandle,
  actions,
}: {
  connections: AutomationConnection[];
  routingMode: RoutingMode;
  unsent: number;
  justSent?: JustSent;
  widget: boolean;
  edgeHandle: boolean;
  actions: HomeBannerActions;
}) {
  const { t, i18n } = useTranslation();
  const setup = homeSetup(connections, routingMode);
  const destinationLabel = setup.needsConnection
    ? t('evesense.home.noCloud')
    : setup.local
      ? t('evesense.router.localDestination')
      : setup.connection?.name ?? t('evesense.router.connectionRequired');

  const noticeId = homeNoticeId(setup.needsConnection, unsent, justSent);
  let notice: HomeBannerItem | undefined;
  if (noticeId === 'connect') {
    notice = {
      id: noticeId,
      icon: CloudOff,
      title: t('evesense.banner.connectTitle'),
      text: t('evesense.banner.connectText'),
      cta: t('evesense.router.connect'),
      onPress: actions.openConnections,
    };
  } else if (noticeId === 'unsent') {
    notice = {
      id: noticeId,
      icon: CloudOff,
      title: t('evesense.banner.unsentTitle', { count: unsent }),
      text: t('evesense.banner.unsentText'),
      cta: t('evesense.banner.unsentCta'),
      onPress: actions.openActivity,
    };
  } else if (noticeId === 'sent' && justSent) {
    notice = {
      id: noticeId,
      icon: CircleCheck,
      title: t('evesense.banner.sentTitle', { destination: justSent.destination }),
      text: t('evesense.banner.sentText', {
        name: justSent.name,
        time: justSent.at.toLocaleTimeString(localeTag(i18n.language), {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }),
      cta: t('evesense.banner.sentCta'),
      onPress: () => {
        actions.clearJustSent();
        actions.openActivity();
      },
    };
  }

  const tipAction: Record<HomeTipId, () => void> = {
    shake: actions.openGestures,
    doubleTap: actions.openGestures,
    hold: actions.openGestures,
    lock: actions.startHandsFree,
    widget: actions.pinWidget,
    edge: actions.openAppearance,
    offline: actions.openActivity,
    look: actions.openAppearance,
    guide: actions.reopenGuide,
  };
  const tips: HomeBannerItem[] = homeTipIds({ widget, edgeHandle }).map(id => ({
    id,
    icon: HOME_TIP_ICONS[id],
    onPress: tipAction[id],
    title: t(`evesense.banner.tips.${id}.title`),
    text: t(`evesense.banner.tips.${id}.text`),
    cta: t(`evesense.banner.tips.${id}.cta`),
  }));

  return { needsConnection: setup.needsConnection, destinationLabel, notice, tips };
}
