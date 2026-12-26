import type { RouterDecision } from '../08-route/4-validate';
import type { IntentInput } from './2-request';
import { parseIntentResponse, type RouterActionType, type RouterIntent } from './3-schema';

export interface IntentResult {
  intent: RouterIntent;
  /** Only for intent "action": which kind of workflow call. */
  action: RouterActionType | null;
  language: 'vi' | 'en';
}

/** Reads the model's answer and keeps it consistent with what the app actually sent. */
export function readIntent(content: unknown, input: IntentInput): IntentResult | undefined {
  const answer = parseIntentResponse(content);
  if (!answer) return undefined;
  const { intent, language } = answer;
  if (intent !== 'action') return { intent, action: null, language };
  const waiting = Boolean(input.pending?.question.trim());
  let action: RouterActionType = answer.action ?? 'new_capture';
  // "answer" needs a question waiting for it, and "correction" a capture to correct with none waiting; otherwise it is a new note.
  if (action === 'answer' && !waiting) action = 'new_capture';
  if (action === 'correction' && (!input.previous || waiting)) action = 'new_capture';
  return { intent, action, language };
}

/** Where the graph goes after the intent step. */
export type IntentNext = 'greeting' | 'off_topic' | 'route' | 'done';

export function nextAfterIntent(result: IntentResult): IntentNext {
  if (result.intent === 'greeting') return 'greeting';
  if (result.intent === 'off_topic') return 'off_topic';
  return result.action === 'new_capture' ? 'route' : 'done';
}

/** The decision for an answer or a correction, which need no further step; undefined otherwise. */
export function intentDecision(result: IntentResult, input: IntentInput & { selectedTaskId?: string | null }): RouterDecision | undefined {
  if (nextAfterIntent(result) !== 'done') return undefined;
  const selected = input.selectedTaskId && input.tasks.some(task => task.id === input.selectedTaskId) ? input.selectedTaskId : null;
  const base: RouterDecision = {
    action: 'route', taskId: selected, confidence: 1, fields: [], missing: [], question: null, askField: null,
    options: [], reply: null, language: result.language, intent: 'action', actionType: result.action,
  };
  // A correction always goes to the workflow the corrected capture went to; that workflow works out the new values.
  if (result.action === 'correction') return { ...base, taskId: input.previous!.taskId, correctsPrevious: true };
  // An answer belongs to the capture the workflow asked about, which stays where it is.
  return base;
}
