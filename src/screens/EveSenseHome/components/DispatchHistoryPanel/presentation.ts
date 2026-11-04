import {
  CircleCheck,
  CircleHelp,
  Clock3,
  CloudOff,
  MessageSquareMore,
  Smartphone,
  TriangleAlert,
} from 'lucide-react-native';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';

export const historyPresentation = {
  accepted: { Icon: Clock3, tone: 'info' },
  completed: { Icon: CircleCheck, tone: 'success' },
  review_required: { Icon: MessageSquareMore, tone: 'warning' },
  remote_error: { Icon: TriangleAlert, tone: 'error' },
  unknown: { Icon: CircleHelp, tone: 'warning' },
  local: { Icon: Smartphone, tone: 'neutral' },
  queued: { Icon: CloudOff, tone: 'warning' },
} as const satisfies Record<
  DispatchHistoryEntry['processingState'],
  { Icon: typeof Clock3; tone: string }
>;
