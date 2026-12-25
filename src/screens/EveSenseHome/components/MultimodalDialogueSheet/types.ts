import type { ProcessingState } from '@/services/evesense/deliveryStatus';
import type {
  AutomationConnection,
  QuickTask,
  TriggerSource,
  EveSenseTemplateId,
  RoutingMode,
  InferredIntent,
} from '@/types/evesense';
import type { CaptureDraft } from '../../types';
import type { SharedContent } from '@/services/device/shareIn';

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
  /** The profile chip the user tapped ('auto' when none); a keyword guess is not a choice. Defaults to inferredIntent. */
  chosenIntent?: InferredIntent;
  onDraftChange: (draft: CaptureDraft) => void;
  onConfirmDispatch: (draft: CaptureDraft) => Promise<void>;
  onSaveArchive?: (draft: CaptureDraft) => Promise<void>;
  /** Everything below is optional: a missing handler hides its control. */
  connections?: AutomationConnection[];
  selectedConnectionId?: string;
  onSelectDestination?: (id: string) => void;
  onSelectIntent?: (intent: InferredIntent) => void;
  onSelectTemplate?: (templateId: EveSenseTemplateId) => void;
  onSaveLocal?: (draft: CaptureDraft) => Promise<void>;
  onSchedule?: (draft: CaptureDraft, choice: { at?: string; wifiOnly?: boolean }) => Promise<void>;
  onSendMany?: (draft: CaptureDraft, connectionIds: string[]) => Promise<void>;
  onToggleArchive?: (enabled: boolean) => void;
  /** A new capture starts; `reroute` when the router had picked the last one's task, so the next is routed afresh. */
  onNewCapture?: (reroute?: boolean) => void;
  /** In the chat, how long a clear route waits before it is sent, so it can be undone. */
  autoSendDelayMs?: number;
  onHandsFree?: () => void;
  onOpenActivity?: () => void;
  /** Text and files sent from another app; added to the draft, never sent by itself. */
  shared?: SharedContent | null;
  onSharedConsumed?: () => void;
  /** Reopening to continue the same conversation (hands-free follow-up). */
  keepThread?: boolean;
  /** Switch the capture being written to another installed task. */
  onPickTask?: (task: QuickTask) => void;
  isTransmitting: boolean;
  transmissionFeedback: {
    type: 'idle' | 'success' | 'error';
    message: string;
    processingState?: ProcessingState;
    delivery?: 'local' | 'remote' | 'queued';
    /** The AI's own words, without the delivery message. */
    reply?: string;
    /** Short answers the user can tap. */
    suggestions?: string[];
    fields?: import('@/services/evesense/workflowFields').WorkflowField[];
  };
}

export type DialogueQuickAction = {
  id: string;
  label: string;
  actionText: string;
  icon?: string;
};
