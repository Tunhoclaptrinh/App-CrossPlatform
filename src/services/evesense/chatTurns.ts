import { maskSensitive } from './captureText';

/** One exchange of the open chat. Kept in memory only. */
export interface ChatTurn {
  /** The capture it belongs to; sending that capture again replaces the turn. */
  key: string;
  user: string;
  reply?: string;
  /** Connection that received it. */
  destination?: string;
  /** False when it stayed on the phone, so it is never sent as context. */
  remote: boolean;
  /** The exchange in the order it happened (notes, the workflow's questions, answers), for display. */
  messages?: HistoryMessage[];
}

export interface HistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

const KEPT_TURNS = 20;
const SENT_TURNS = 6;
const TEXT_LIMIT = 1000;
const MAX_SUGGESTIONS = 4;
const SUGGESTION_LIMIT = 60;

export function recordTurn(turns: ChatTurn[], turn: ChatTurn): ChatTurn[] {
  const index = turns.findIndex(item => item.key === turn.key);
  const next =
    index < 0
      ? [...turns, turn]
      : turns.map((item, at) => (at === index ? turn : item));
  return next.slice(-KEPT_TURNS);
}

/** Masked and capped: how any chat text is sent as context. */
export const cleanHistoryText = (text: string) => maskSensitive(text).slice(0, TEXT_LIMIT);

/** A turn as messages in the order they happened: the whole exchange when kept, else the note and the reply. */
export const turnMessages = (turn: ChatTurn): HistoryMessage[] =>
  turn.messages?.length
    ? turn.messages
    : [
        { role: 'user', text: turn.user },
        ...(turn.reply ? [{ role: 'assistant' as const, text: turn.reply }] : []),
      ];

/**
 * Earlier turns the AI may be reminded of: only those the same destination has
 * already received, always masked, newest few.
 */
export function historyFor(
  turns: ChatTurn[],
  destination: string | undefined,
): HistoryMessage[] {
  if (!destination) return [];
  return turns
    .filter(turn => turn.remote && turn.destination === destination)
    .slice(-SENT_TURNS)
    .flatMap(turn => [
      { role: 'user' as const, text: cleanHistoryText(turn.user) },
      ...(turn.reply
        ? [{ role: 'assistant' as const, text: cleanHistoryText(turn.reply) }]
        : []),
    ]);
}

/** `suggestions` of a workflow reply: short answers the user can tap. */
export function parseSuggestions(data: unknown): string[] {
  const list = (data as { suggestions?: unknown } | null | undefined)
    ?.suggestions;
  if (!Array.isArray(list)) return [];
  return Array.from(
    new Set(
      list
        .filter((item): item is string => typeof item === 'string')
        .map(item => item.trim())
        .filter(item => item && item.length <= SUGGESTION_LIMIT),
    ),
  ).slice(0, MAX_SUGGESTIONS);
}
