import type { LucideIcon } from 'lucide-react-native';
import type { InferredIntent } from '@/types/evesense';

export interface SensingProfile {
  id: InferredIntent;
  label: string;
  icon: LucideIcon;
  color: string;
  prompt: string;
  subPrompt: string;
}

export interface CaptureDraft {
  conversation?: import('@/services/evesense/evidenceArchive').ArchiveMessage[];
  note: string;
  /** Earlier turns of this chat, so the AI can follow up. */
  history?: import('@/services/evesense/chatTurns').HistoryMessage[];
  files?: import('@/services/evesense/fileAttachments').CapturedFile[];
  imageBase64?: string;
  imageMimeType?: 'image/jpeg' | 'image/png';
  /** Values the user confirmed or corrected in the draft card. */
  fields?: import('@/services/evesense/captureDrafts').CaptureFields;
  /** Fixes the capture sent just before in this chat (sent to the same task). */
  correction?: boolean;
}
