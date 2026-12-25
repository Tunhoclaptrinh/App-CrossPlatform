import { maskSensitive } from '@/services/evesense/captureText';
import type { ChatTurn, HistoryMessage } from '@/services/evesense/chatTurns';

/** Same limit as the chat keeps for each message. */
const TEXT_LIMIT = 1000;

/**
 * The last messages of the open chat for the router's rewrite step, oldest
 * first: every exchange that already went to a workflow (whatever the
 * destination), in the order it happened, masked. Turns kept on the phone are
 * left out, as for `historyFor`.
 */
export function chatHistory(turns: ChatTurn[], limit: number): HistoryMessage[] {
  const clean = (text: string) => maskSensitive(text).slice(0, TEXT_LIMIT);
  return turns
    .filter(turn => turn.remote)
    .flatMap(turn => turn.messages?.length
      ? turn.messages
      : [{ role: 'user' as const, text: turn.user }, ...(turn.reply ? [{ role: 'assistant' as const, text: turn.reply }] : [])])
    .filter(message => message.text.trim())
    .slice(-limit)
    .map(message => ({ role: message.role, text: clean(message.text) }));
}
