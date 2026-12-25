import type { AutomationConnection, EveSenseTemplateId, QuickTask } from '@/types/evesense';
import type { CaptureFields } from '@/services/evesense/captureDrafts';
import type { HistoryMessage } from '@/services/evesense/chatTurns';
import type { ArchiveMessage } from '@/services/evesense/evidenceArchive';
import type { CapturedFile } from '@/services/evesense/fileAttachments';
import type { ImageAttachment } from '@/services/evesense/media';
import { isAiTemplate } from '@/screens/QuickTaskEditor/aiDestination';
import { maskSensitive } from '@/services/evesense/captureText';
import { maskWorkflowField } from '@/services/evesense/workflowFields';
import type { CaptureDraft } from '../../types';
import type { MultimodalDialogueSheetProps } from './types';

type Feedback = MultimodalDialogueSheetProps['transmissionFeedback'];

/** Minutes and seconds of a recording, e.g. 1:05. */
export const clockTime = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

/** A fresh id for the capture being written, so its draft can be saved and resumed. */
export const newCaptureKey = () =>
  `capture-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Templates whose answer comes from an AI workflow, so they need a real webhook. */
export const needsAiDestination = (templateId?: EveSenseTemplateId) =>
  Boolean(
    templateId &&
      (isAiTemplate(templateId) || templateId === 'ai_invoice' || templateId === 'shared_savings'),
  );

/** True when the connection cannot take a capture: none, the phone, or no webhook address. */
export const unusableDestination = (connection?: AutomationConnection) =>
  !connection || connection.provider === 'device' || !connection.webhookUrl.trim();

/**
 * What the chat shows once a capture went through. An AI capture that could
 * only be saved on the phone says so in place of the delivery summary, while
 * any reply or journal warning on later lines is kept.
 */
export function deliverySummary({
  feedback,
  selectedTask,
  boundConnection,
  connections,
  savedWithoutDestinationText,
}: {
  feedback: Feedback;
  selectedTask: QuickTask | null;
  boundConnection?: AutomationConnection;
  connections: AutomationConnection[];
  savedWithoutDestinationText: string;
}) {
  const completed = feedback.type === 'success';
  const savedOnDevice = completed && feedback.delivery === 'local';
  const configured =
    boundConnection ?? connections.find(item => item.id === selectedTask?.connectionId);
  const savedWithoutDestination =
    savedOnDevice && needsAiDestination(selectedTask?.templateId) && unusableDestination(configured);
  const lines = feedback.message.split('\n');
  // "Sent to X (HTTP 200)" repeats the status line above the card; the destination's own reply is what matters.
  const technical = completed && !savedOnDevice && lines.length > 1 && /\(HTTP \d{3}\)\s*$/.test(lines[0]);
  const message = savedWithoutDestination
    ? [savedWithoutDestinationText, ...lines.slice(1)].join('\n')
    : technical
    ? lines.slice(1).join('\n')
    : feedback.message;
  const status = savedOnDevice ? 'local' : feedback.processingState ?? 'done';
  return { completed, savedOnDevice, savedWithoutDestination, message, status };
}

/**
 * The capture as it will be sent: empty field values are dropped, the photo
 * goes only once it is ready, and earlier turns only when there are some.
 */
export function buildCaptureDraft({
  note,
  conversation,
  files,
  attachment,
  attachmentReady,
  history,
  fields,
}: {
  note: string;
  conversation?: ArchiveMessage[];
  files?: CapturedFile[];
  attachment?: ImageAttachment;
  attachmentReady: boolean;
  history: HistoryMessage[];
  fields: CaptureFields;
}): CaptureDraft {
  const values = Object.fromEntries(Object.entries(fields).filter(([, value]) => value));
  return {
    note,
    conversation,
    files,
    imageBase64: attachmentReady ? attachment?.base64 : undefined,
    imageMimeType: attachmentReady ? attachment?.mimeType : undefined,
    ...(history.length ? { history } : null),
    ...(Object.keys(values).length ? { fields: values as CaptureFields } : null),
  };
}

/** Everything that can hold the send button back. */
export interface SendBlockers {
  busy: boolean;
  closeConfirmation: boolean;
  photoVisible: boolean;
  editing: boolean;
  deleting: boolean;
  hasContent: boolean;
  typingCommand: boolean;
  imageError: boolean;
  attachmentPending: boolean;
  attachmentEditor: boolean;
  picking: boolean;
  audioBusy: boolean;
  missingInput: boolean;
  invalidField: boolean;
  /** A Drive copy was asked for, but the capture stays on the phone. */
  driveArchiveOffline: boolean;
}

/** The capture can be sent only with content and nothing else open or pending. */
export function canSendCapture(state: SendBlockers): boolean {
  return (
    state.hasContent &&
    !state.busy &&
    !state.closeConfirmation &&
    !state.photoVisible &&
    !state.editing &&
    !state.deleting &&
    !state.typingCommand &&
    !state.imageError &&
    !state.attachmentPending &&
    !state.attachmentEditor &&
    !state.picking &&
    !state.audioBusy &&
    !state.missingInput &&
    !state.invalidField &&
    !state.driveArchiveOffline
  );
}

/** Longest text the composer holds. */
export const MAX_COMPOSER_LENGTH = 4000;

/** Adds a block of text on a new line, cut to what the composer holds. */
export const appendLine = (current: string, text: string) =>
  [current.trim(), text].filter(Boolean).join('\n').slice(0, MAX_COMPOSER_LENGTH);

/** Dictated words follow what was typed before dictation started. */
export const appendDictation = (base: string, text: string) =>
  [base, text].filter(Boolean).join(' ').slice(0, MAX_COMPOSER_LENGTH);

/** True when adding shared text would go past what the composer holds. */
export const sharedTextTrimmed = (current: string, text: string) =>
  (current.trim() ? current.length + 1 : 0) + text.length > MAX_COMPOSER_LENGTH;

/** The capture with long numbers (cards, accounts, phones) hidden except their last digits. */
export function maskDraft(draft: CaptureDraft): CaptureDraft {
  return {
    ...draft,
    note: maskSensitive(draft.note),
    // History is already masked.
    conversation: draft.conversation?.map(message => ({ ...message, text: maskSensitive(message.text) })),
    fields: draft.fields
      ? {
          ...draft.fields,
          vendor: draft.fields.vendor ? maskSensitive(draft.fields.vendor) : undefined,
          location: draft.fields.location ? maskSensitive(draft.fields.location) : undefined,
          custom: draft.fields.custom?.map(field => ({
            label: maskSensitive(field.label),
            value: maskSensitive(field.value),
          })),
          workflow: draft.fields.workflow?.map(maskWorkflowField),
        }
      : undefined,
  };
}

/**
 * The same capture with the user's answer to the AI added. A tapped answer
 * can ask the AI to fill missing values, so empty form fields stop being required.
 */
export function withAnswer(
  draft: CaptureDraft,
  note: string,
  text: string,
  message: Omit<ArchiveMessage, 'role'>,
): CaptureDraft {
  return {
    ...withoutEmptyRequired(draft),
    note: [note, text].filter(Boolean).join('\n'),
    conversation: [...(draft.conversation ?? []), { ...message, role: 'user' }],
  };
}

/** A written answer to the workflow's question may fill the empty required fields itself; the workflow checks again. */
export function withoutEmptyRequired(draft: CaptureDraft): CaptureDraft {
  if (!draft.fields?.workflow) return draft;
  return {
    ...draft,
    fields: {
      ...draft.fields,
      workflow: draft.fields.workflow.map(field => (field.value.trim() ? field : { ...field, required: false })),
    },
  };
}

/** Why a shared file could not join the draft. */
export type ShareRejection = 'unreadable' | 'photoLimit' | 'tooMany' | (string & {});

/**
 * The note after content arrived from another app: what was skipped (each
 * reason once, with the total count) or that it was added, plus a word
 * when the text had to be cut.
 */
export function sharedNotice(
  rejected: ShareRejection[],
  trimmed: boolean,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  const reasons = [...new Set(rejected)].map(reason => t(`evesense.chat.shared.reasons.${reason}`));
  return [
    reasons.length
      ? t('evesense.chat.shared.skipped', { count: rejected.length, reason: reasons.join(', ') })
      : t('evesense.chat.shared.added'),
    trimmed ? t('evesense.chat.shared.trimmed') : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Empty-state tiles that start a capture of a given kind by typing. */
export const TILE_TEMPLATES = {
  stash: 'inventory',
  schedule: 'calendar',
  report: 'field_report',
} as const satisfies Record<string, EveSenseTemplateId>;

/** A capture's exchange in the order it happened: each note, the questions asked after it, then the last reply. */
export function exchangeOf(
  notes: string[],
  asks: { after: number; text: string }[],
  reply?: string,
  /**
   * The flow picker's questions, each after the note it was asked about (the first when
   * unknown). A tapped choice is shown as the user's reply; a typed one is the next note already.
   */
  picked?: { question: string; answer?: string; after?: number; typed?: boolean }[],
): { role: 'user' | 'assistant'; text: string }[] {
  const messages: { role: 'user' | 'assistant'; text: string }[] = [];
  notes.forEach((text, index) => {
    if (text.trim()) messages.push({ role: 'user', text });
    (picked ?? [])
      .filter(item => Math.min(Math.max(item.after ?? 0, 0), notes.length - 1) === index)
      .forEach(item => {
        messages.push({ role: 'assistant', text: item.question });
        if (item.answer && !item.typed) messages.push({ role: 'user', text: item.answer });
      });
    asks.filter(ask => ask.after === index).forEach(ask => messages.push({ role: 'assistant', text: ask.text }));
  });
  const last = messages[messages.length - 1];
  if (reply && !(last?.role === 'assistant' && last.text === reply)) messages.push({ role: 'assistant', text: reply });
  return messages;
}
