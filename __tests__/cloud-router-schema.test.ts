import {
  parseRouterResponse,
  ROUTER_PROMPT_VERSION,
  ROUTER_SYSTEM_PROMPT,
  routerResponseSchema,
} from '@/services/ai/cloudRouter';
import { ASK } from '@/services/ai/cloudRouter/05-route/1-prompt/2-actions/2-ask';
import { CHAT } from '@/services/ai/cloudRouter/05-route/1-prompt/2-actions/3-chat';
import { NONE } from '@/services/ai/cloudRouter/05-route/1-prompt/2-actions/4-none';
import { ROUTE } from '@/services/ai/cloudRouter/05-route/1-prompt/2-actions/1-route';
import { CORRECTIONS } from '@/services/ai/cloudRouter/05-route/1-prompt/3-corrections';
import { EXAMPLES } from '@/services/ai/cloudRouter/05-route/1-prompt/5-examples';
import { ROLE } from '@/services/ai/cloudRouter/05-route/1-prompt/1-role';
import { RULES } from '@/services/ai/cloudRouter/05-route/1-prompt/4-rules';

const { createHash }: {
  createHash(algorithm: 'sha256'): { update(text: string): { digest(encoding: 'hex'): string } };
} = require('crypto');

/** The JSON schema the router sent before it was generated from zod. */
const HAND_WRITTEN_SCHEMA = {
  name: 'evesense_router',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['action', 'task_id', 'confidence', 'fields', 'missing', 'question', 'ask_field', 'options', 'reply', 'language', 'corrects_previous'],
    properties: {
      action: { type: 'string', enum: ['route', 'ask', 'chat', 'none'] },
      task_id: { anyOf: [{ type: 'string', enum: ['t_exp', 't_cal'] }, { type: 'null' }] },
      confidence: { type: 'number' },
      fields: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['key', 'value', 'evidence'],
          properties: { key: { type: 'string' }, value: { type: 'string' }, evidence: { type: 'string' } },
        },
      },
      missing: { type: 'array', items: { type: 'string' } },
      question: { type: ['string', 'null'] },
      ask_field: { type: ['string', 'null'] },
      options: { type: 'array', items: { type: 'string' } },
      reply: { type: ['string', 'null'] },
      language: { type: 'string', enum: ['vi', 'en'] },
      corrects_previous: { type: 'boolean' },
    },
  },
};

describe('router prompt sections', () => {
  test('the sections join into the prompt, in order', () => {
    const order = [ROLE, ROUTE, ASK, CHAT, NONE, CORRECTIONS, RULES, EXAMPLES].map(part => ROUTER_SYSTEM_PROMPT.indexOf(part));
    expect(order.every(index => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(ROUTER_SYSTEM_PROMPT).toContain('\n\nCHOOSE EXACTLY ONE ACTION\n\n1. "route"');
  });

  test('the prompt text is pinned to its version: edit the text, bump ROUTER_PROMPT_VERSION and this hash', () => {
    const hash = createHash('sha256').update(ROUTER_SYSTEM_PROMPT).digest('hex');
    expect({ version: ROUTER_PROMPT_VERSION, hash }).toEqual({
      version: '2026-12-25.2',
      hash: 'ee53a754d083d2c7dbf514f5427d535196f0314746c1c070e9d0d1f8d91f3300',
    });
  });
});

describe('router response model', () => {
  test('the generated JSON schema equals the hand-written one', () => {
    expect(routerResponseSchema(['t_exp', 't_cal'])).toEqual(HAND_WRITTEN_SCHEMA);
  });

  test('with no tasks, task_id is closed to a placeholder', () => {
    expect(routerResponseSchema([]).schema.properties?.task_id).toEqual({ anyOf: [{ type: 'string', enum: ['__none__'] }, { type: 'null' }] });
  });

  test('a non-object or an unknown action is dropped', () => {
    const options = { taskIds: ['t_exp'] };
    expect(parseRouterResponse('route', options)).toBeUndefined();
    expect(parseRouterResponse([], options)).toBeUndefined();
    expect(parseRouterResponse({ action: 'send' }, options)).toBeUndefined();
  });

  test('other bad fields fall back and bad list items are skipped', () => {
    const answer = parseRouterResponse({
      action: 'route',
      task_id: 'deleted',
      confidence: 'high',
      fields: [{ key: 'amount', value: '45000', evidence: '45k' }, { key: 1 }, null],
      missing: ['amount', 2],
      question: 7,
      options: 'Chi tiêu',
      language: 'fr',
      corrects_previous: 'yes',
    }, { taskIds: ['t_exp'], appLanguage: 'en' });
    expect(answer).toEqual({
      action: 'route',
      task_id: null,
      confidence: 0,
      fields: [{ key: 'amount', value: '45000', evidence: '45k' }],
      missing: ['amount'],
      question: null,
      ask_field: null,
      options: [],
      reply: null,
      language: 'en',
      corrects_previous: false,
    });
  });
});
