import type { ProcessingState } from '@/services/evesense/deliveryStatus';
import type {
  AutomationConnection,
  QuickTask,
  TriggerSource,
  RoutingMode,
  InferredIntent,
} from '@/types/evesense';
import type { CaptureDraft } from '../../types';

export interface DraftMessage {
  id: string;
  text: string;
  timestamp: string;
}

export interface MultimodalDialogueSheetProps {
  visible: boolean;
  onClose: () => void;
  selectedTask: QuickTask | null;
  /** Text already heard (hands-free); the user reviews it before sending. */
  initialNote?: string;
  activeProfileLabel: string;
  activeProfileColor: string;
  boundConnection?: AutomationConnection;
  destinationLabel: string;
  triggerSource?: TriggerSource;
  routingMode: RoutingMode;
  inferredIntent: InferredIntent;
  onDraftChange: (draft: CaptureDraft) => void;
  onConfirmDispatch: (draft: CaptureDraft) => Promise<void>;
  onSaveArchive?: (draft: CaptureDraft) => Promise<void>;
  isTransmitting: boolean;
  transmissionFeedback: {
    type: 'idle' | 'success' | 'error';
    message: string;
    processingState?: ProcessingState;
  };
}

export type DialogueQuickAction = {
  id: string;
  label: string;
  actionText: string;
  icon?: string;
};
