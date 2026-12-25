import { cleanHistoryText, turnMessages, type ChatTurn, type HistoryMessage } from '@/services/evesense/chatTurns';

export function chatHistory(turns: ChatTurn[], limit: number): HistoryMessage[] {
  return turns
    .filter(turn => turn.remote)
    .flatMap(turnMessages)
    .filter(message => message.text.trim())
    .slice(-limit)
    .map(message => ({ role: message.role, text: cleanHistoryText(message.text) }));
}
