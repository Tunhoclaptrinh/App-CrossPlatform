import type { AutomationConnection, QuickTask, TriggerSource } from '@/types/evesense';

export interface MultimodalDialogueSheetProps {
  visible: boolean;
  onClose: () => void;
  selectedTask: QuickTask | null;
  activeProfileLabel: string;
  activeProfileColor: string;
  boundConnection?: AutomationConnection;
  destinationLabel: string;
  triggerSource?: TriggerSource;
  onConfirmDispatch: () => Promise<void>;
  isTransmitting: boolean;
  transmissionFeedback: {
    type: 'idle' | 'success' | 'error';
    message: string;
  };
}

export type DialogueQuickAction = {
  id: string;
  label: string;
  actionText: string;
  icon?: string;
};
