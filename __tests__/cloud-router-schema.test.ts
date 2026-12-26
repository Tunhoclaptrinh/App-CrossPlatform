import {
  GREETING_PROMPT_VERSION,
  GREETING_SYSTEM_PROMPT,
  INTENT_PROMPT_VERSION,
  INTENT_RESPONSE_SCHEMA,
  INTENT_SYSTEM_PROMPT,
  OFF_TOPIC_PROMPT_VERSION,
  OFF_TOPIC_SYSTEM_PROMPT,
  parseIntentResponse,
  parseRouterResponse,
  REPLY_RESPONSE_SCHEMA,
  ROUTER_PROMPT_VERSION,
  ROUTER_SYSTEM_PROMPT,
  routerResponseSchema,
} from '@/services/ai/cloudRouter';
import { ROLE } from '@/services/ai/cloudRouter/08-route/1-prompt/1-role';
import { ROUTE } from '@/services/ai/cloudRouter/08-route/1-prompt/2-actions/1-route';
import { ASK } from '@/services/ai/cloudRouter/08-route/1-prompt/2-actions/2-ask';
import { RULES } from '@/services/ai/cloudRouter/08-route/1-prompt/3-rules';
import { EXAMPLES } from '@/services/ai/cloudRouter/08-route/1-prompt/4-examples';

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
    required: ['action', 'task_id', 'confidence', 'fields', 'missing', 'question', 'ask_field', 'options', 'language'],
    properties: {
      action: { type: 'string', enum: ['route', 'ask'] },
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
      language: { type: 'string', enum: ['vi', 'en'] },
    },
  },
};

describe('router prompt sections', () => {
  test('the sections join into the prompt, in order', () => {
    const order = [ROLE, ROUTE, ASK, RULES, EXAMPLES].map(part => ROUTER_SYSTEM_PROMPT.indexOf(part));
    expect(order.every(index => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(ROUTER_SYSTEM_PROMPT).toContain('\n\nCHỌN ĐÚNG MỘT TRONG HAI HÀNH ĐỘNG\n\n1. "route"');
  });

  test('the prompt text is pinned to its version: edit the text, bump ROUTER_PROMPT_VERSION and this hash', () => {
    const hash = createHash('sha256').update(ROUTER_SYSTEM_PROMPT).digest('hex');
    expect({ version: ROUTER_PROMPT_VERSION, hash }).toEqual({
      version: '2026-12-26.2',
      hash: '923173ebcfe95dd30bc9258885897511e7c8a9c503cab7202c8449420b8a311b',
    });
  });
});

describe('intent, greeting and off-topic prompts', () => {
  const hash = (text: string) => createHash('sha256').update(text).digest('hex');

  test('each prompt text is pinned to its version: edit the text, bump the version and this hash', () => {
    expect({ version: INTENT_PROMPT_VERSION, hash: hash(INTENT_SYSTEM_PROMPT) })
      .toEqual({ version: '2026-12-26.1', hash: '45aa328e9354b0cab12ed6a67af0078830c2e3f6f7d7ea253a1c8a2c9c2d1a2d' });
    expect({ version: GREETING_PROMPT_VERSION, hash: hash(GREETING_SYSTEM_PROMPT) })
      .toEqual({ version: '2026-12-26.1', hash: 'b9c4bcbcfa81364db0fc009b4555887d71dcd03bc20d548c0d5d546eea52d37e' });
    expect({ version: OFF_TOPIC_PROMPT_VERSION, hash: hash(OFF_TOPIC_SYSTEM_PROMPT) })
      .toEqual({ version: '2026-12-26.1', hash: '93726a54f48bad72d9fcd5332f82d9a3efdd63d97fc3d674a63b984008be444c' });
  });

  test('the intent prompt names exactly three intents and the three kinds of action', () => {
    expect(INTENT_SYSTEM_PROMPT).toContain('CHỌN ĐÚNG MỘT TRONG BA Ý ĐỊNH');
    for (const part of ['1. "greeting" (chào hỏi)', '2. "off_topic" (ngoài luồng)', '3. "action" (hành động)', '"new_capture"', '"answer"', '"correction"']) {
      expect(INTENT_SYSTEM_PROMPT).toContain(part);
    }
    expect(INTENT_SYSTEM_PROMPT).not.toContain('"none"');
  });

  test('the intent schema has only intent, action and language; the reply schema is shared by greeting and off-topic', () => {
    expect(INTENT_RESPONSE_SCHEMA.schema).toEqual({
      type: 'object', additionalProperties: false, required: ['intent', 'action', 'language'],
      properties: {
        intent: { type: 'string', enum: ['greeting', 'off_topic', 'action'] },
        action: { anyOf: [{ type: 'string', enum: ['new_capture', 'answer', 'correction'] }, { type: 'null' }] },
        language: { type: 'string', enum: ['vi', 'en'] },
      },
    });
    expect(REPLY_RESPONSE_SCHEMA.schema.required).toEqual(['reply', 'options', 'language']);
    expect(parseIntentResponse({ intent: 'none' })).toBeUndefined();
    expect(parseIntentResponse({ intent: 'action', action: 'send', language: 'fr' })).toEqual({ intent: 'action', action: null, language: 'vi' });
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
      language: 'en',
    });
  });
});
