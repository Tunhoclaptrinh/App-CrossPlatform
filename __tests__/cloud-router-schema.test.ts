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
import { CORRECTIONS } from '@/services/ai/cloudRouter/08-route/1-prompt/3-corrections';
import { RULES } from '@/services/ai/cloudRouter/08-route/1-prompt/4-rules';
import { EXAMPLES } from '@/services/ai/cloudRouter/08-route/1-prompt/5-examples';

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
    required: ['action', 'task_id', 'confidence', 'fields', 'missing', 'question', 'ask_field', 'options', 'language', 'corrects_previous'],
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
      corrects_previous: { type: 'boolean' },
    },
  },
};

describe('router prompt sections', () => {
  test('the sections join into the prompt, in order', () => {
    const order = [ROLE, ROUTE, ASK, CORRECTIONS, RULES, EXAMPLES].map(part => ROUTER_SYSTEM_PROMPT.indexOf(part));
    expect(order.every(index => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(ROUTER_SYSTEM_PROMPT).toContain('\n\nCHỌN ĐÚNG MỘT TRONG HAI HÀNH ĐỘNG\n\n1. "route"');
  });

  test('the prompt text is pinned to its version: edit the text, bump ROUTER_PROMPT_VERSION and this hash', () => {
    const hash = createHash('sha256').update(ROUTER_SYSTEM_PROMPT).digest('hex');
    expect({ version: ROUTER_PROMPT_VERSION, hash }).toEqual({
      version: '2026-12-26.3',
      hash: '97032bd16201d79d2c87d6a35dcc3349479dbc6a3b34da21464788ea07e24816',
    });
  });
});

describe('intent, greeting and off-topic prompts', () => {
  const hash = (text: string) => createHash('sha256').update(text).digest('hex');

  test('each prompt text is pinned to its version: edit the text, bump the version and this hash', () => {
    expect({ version: INTENT_PROMPT_VERSION, hash: hash(INTENT_SYSTEM_PROMPT) })
      .toEqual({ version: '2026-12-26.2', hash: 'e9e834db3845675e9fcd81e2ce5ddaf77cb574282d0b3d04cfd17e5383a58675' });
    expect({ version: GREETING_PROMPT_VERSION, hash: hash(GREETING_SYSTEM_PROMPT) })
      .toEqual({ version: '2026-12-26.1', hash: 'b9c4bcbcfa81364db0fc009b4555887d71dcd03bc20d548c0d5d546eea52d37e' });
    expect({ version: OFF_TOPIC_PROMPT_VERSION, hash: hash(OFF_TOPIC_SYSTEM_PROMPT) })
      .toEqual({ version: '2026-12-26.1', hash: '93726a54f48bad72d9fcd5332f82d9a3efdd63d97fc3d674a63b984008be444c' });
  });

  test('the intent prompt names exactly three intents and nothing else', () => {
    expect(INTENT_SYSTEM_PROMPT).toContain('CHỌN ĐÚNG MỘT TRONG BA Ý ĐỊNH');
    for (const part of ['1. "greeting" (chào hỏi)', '2. "off_topic" (ngoài luồng)', '3. "action" (hành động)']) {
      expect(INTENT_SYSTEM_PROMPT).toContain(part);
    }
    for (const gone of ['"none"', '"new_capture"', '"answer"', '"correction"']) expect(INTENT_SYSTEM_PROMPT).not.toContain(gone);
  });

  test('the intent schema has only intent and language; the reply schema is shared by greeting and off-topic', () => {
    expect(INTENT_RESPONSE_SCHEMA.schema).toEqual({
      type: 'object', additionalProperties: false, required: ['intent', 'language'],
      properties: {
        intent: { type: 'string', enum: ['greeting', 'off_topic', 'action'] },
        language: { type: 'string', enum: ['vi', 'en'] },
      },
    });
    expect(REPLY_RESPONSE_SCHEMA.schema.required).toEqual(['reply', 'options', 'language']);
    expect(parseIntentResponse({ intent: 'none' })).toBeUndefined();
    expect(parseIntentResponse({ intent: 'action', language: 'fr' })).toEqual({ intent: 'action', language: 'vi' });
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
      language: 'en',
      corrects_previous: false,
    });
  });
});
