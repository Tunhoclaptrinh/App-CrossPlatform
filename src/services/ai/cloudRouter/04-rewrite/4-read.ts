import { maskSensitive } from '@/services/evesense/captureText';
import { plainText } from '../shared/text';
import { REWRITE_MAX_TEXT, rewriteMessage, type RewriteInput } from './2-request';
import { parseRewriteResponse } from './3-schema';

export interface Rewrite {
  text: string;
  changed: boolean;
}

export function readRewrite(content: unknown, input: Pick<RewriteInput, 'text'>): Rewrite | undefined {
  const answer = parseRewriteResponse(content);
  if (!answer) return undefined;
  const original = rewriteMessage(input);
  const text = maskSensitive(answer.standalone_text.replace(/\s+/g, ' ').trim()).slice(0, REWRITE_MAX_TEXT);
  if (!text || plainText(text) === plainText(original)) return { text: original, changed: false };
  return { text, changed: true };
}
