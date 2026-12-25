import type {
  AutomationConnection,
  EveSenseTemplateId,
  InferredIntent,
  QuickTask,
  RoutingMode,
  TriggerSource,
} from '@/types/evesense';
import { resolveIntent } from '@/services/evesense';
import type { DispatchResult, DispatchTaskPayload } from '@/services/evesense/dispatcher';
import { parseSuggestions } from '@/services/evesense/chatTurns';
import {
  captureFieldsError,
  captureFieldValues,
  hasCaptureFieldContent,
  parseWorkflowFields,
} from '@/services/evesense/workflowFields';
import { missingCaptureInput } from './captureRequirements';
import { captureOutcome, type CaptureOutcome } from './captureHaptics';
import type { CaptureDraft } from './types';

/** What the phone's sensors say about how the capture started. */
export function sensorMotion(triggerSource: TriggerSource) {
  if (triggerSource === 'shake_gesture') return 'shake_detected';
  if (triggerSource === 'double_tap') return 'double_tap';
  return 'stationary';
}

/**
 * The event sent for a capture. Field values travel in `data.fields`; the
 * draft's own field set is not sent as is.
 */
export function buildCapturePayload({
  capture,
  routingMode,
  profile,
  eventId,
  triggerSource,
  hapticFeedback,
  destination,
  correctionOf,
  extra = {},
}: {
  capture: CaptureDraft;
  routingMode: RoutingMode;
  profile: InferredIntent;
  eventId?: string;
  triggerSource: TriggerSource;
  hapticFeedback: boolean;
  destination: string;
  /** Event id of the capture a correction fixes, so the workflow can update that record. */
  correctionOf?: string;
  extra?: Record<string, unknown>;
}): DispatchTaskPayload {
  const { fields, correction, ...content } = capture;
  const inferred = resolveIntent(routingMode, profile, capture.note);
  return {
    ...content,
    eventId,
    routingMode,
    inferredIntent: inferred.intent,
    confidenceScore: inferred.confidence,
    transcript: capture.note,
    triggerSource,
    sensorContext: { motion: sensorMotion(triggerSource), hapticFeedback },
    data: {
      profileId: profile,
      destination,
      ...(fields ? { fields: captureFieldValues(fields) } : null),
      ...(correction ? { correction: true, ...(correctionOf ? { correctionOf } : null) } : null),
      ...extra,
    },
  };
}

/** A translation key with its options, for a message shown in the chat. */
export interface CaptureProblem {
  key: string;
  options?: Record<string, unknown>;
}

/**
 * Why a capture cannot be sent yet, checked in this order: a field with a
 * bad value, input the template needs, then nothing at all to send.
 */
export function captureProblem(
  templateId: EveSenseTemplateId | undefined,
  capture: CaptureDraft,
): CaptureProblem | undefined {
  const invalid = capture.fields && captureFieldsError(capture.fields);
  if (invalid) return { key: 'evesense.chat.workflow.fixField', options: { field: invalid } };
  const missing = missingCaptureInput(templateId, capture);
  if (missing) return { key: `evesense.archive.required.${missing}` };
  if (
    !capture.note.trim() &&
    !capture.imageBase64 &&
    !capture.files?.length &&
    !hasCaptureFieldContent(capture.fields)
  ) {
    return { key: 'evesense.router.emptyInput' };
  }
  return undefined;
}

/**
 * A capture is only kept on the phone when asked to, or when the task keeps
 * a record and there is nowhere real to send it.
 */
export function savesOnDevice({
  archiveOnly,
  task,
  routingMode,
  connection,
}: {
  archiveOnly: boolean;
  task: QuickTask;
  routingMode?: RoutingMode;
  connection?: AutomationConnection;
}): boolean {
  return Boolean(
    archiveOnly ||
      (task.archive?.enabled &&
        (routingMode === 'edge_local' || !connection || connection.provider === 'device')),
  );
}

/** Hours and minutes, e.g. 09:05, for "you sent this at …". */
export const clockLabel = (at: Date) =>
  `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;

const ANSWERED = ['accepted', 'completed', 'review_required'];

/** The AI's own words in a workflow answer, if it gave any. */
export function cloudReplyOf(result: DispatchResult): string | undefined {
  if (!ANSWERED.includes(result.processingState ?? '')) return undefined;
  const data = result.data;
  return data && typeof data === 'object' && 'aiReply' in data && typeof data.aiReply === 'string'
    ? data.aiReply
    : undefined;
}

/**
 * The chat message after a send: the delivery summary, the reply on the
 * next line, and a warning when the send could not be written to history.
 */
export function deliveryMessage(result: DispatchResult, reply: string | undefined, notRecorded: string) {
  const summary = reply ? `${result.message}\n${reply}` : result.message;
  return result.historySaved === false ? `${summary}\n${notRecorded}` : summary;
}

/** Short answers and form fields the workflow sent back, when it answered remotely. */
export function workflowFollowUps(result: DispatchResult, cloudReply?: string) {
  return {
    suggestions: cloudReply ? parseSuggestions(result.data) : [],
    fields:
      ANSWERED.includes(result.processingState ?? '') && result.delivery === 'remote'
        ? parseWorkflowFields(result.data)
        : [],
  };
}

/**
 * The event for one of several destinations: the first keeps the capture's
 * id, earlier turns go only to the chosen destination, and on-device mode
 * still lets these explicit sends go out.
 */
export function fanOutPayload(
  payload: DispatchTaskPayload,
  {
    index,
    connectionId,
    boundConnectionId,
    newId,
  }: { index: number; connectionId: string; boundConnectionId?: string; newId: () => string },
): DispatchTaskPayload {
  return {
    ...payload,
    eventId: index === 0 ? payload.eventId : newId(),
    history: connectionId === boundConnectionId ? payload.history : undefined,
    routingMode: payload.routingMode === 'edge_local' ? 'hybrid_auto' : payload.routingMode,
  };
}

/** How a send to several destinations went overall: any failure wins, then any queued send. */
export function fanOutOutcome(results: Pick<DispatchResult, 'success' | 'delivery' | 'processingState'>[]): CaptureOutcome {
  const outcomes = results.map(captureOutcome);
  if (outcomes.includes('error')) return 'error';
  if (outcomes.includes('queued')) return 'queued';
  return 'success';
}
