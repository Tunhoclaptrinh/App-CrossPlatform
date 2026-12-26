import fixture from './fixtures/router-cases.json';
import intentFixture from './fixtures/intent-cases.json';
import { buildIntentRequest, buildRouterRequest, INTENT_PROMPT, INTENT_PROMPT_VERSION, ROUTER_INTENTS, ROUTER_ACTION_TYPES, ROUTER_PROMPT_VERSION, type RouterTaskSpec } from '@/services/ai/cloudRouter';
import { parseHuman, REWRITE_PROMPT, ROUTER_PROMPT } from '@/services/ai/cloudRouter';
/** The filled human message back to its values (router or rewrite template). */
const readUser = (content: string): any => parseHuman(ROUTER_PROMPT, content) ?? parseHuman(REWRITE_PROMPT, content);


type Case = {
  id: string;
  text: string;
  photo_text?: string;
  has_photo?: boolean;
  expect: { action: string | string[]; kind: string | null; taskId?: string };
};
/** What the route step answers; greetings and off-topic questions are in the intent cases. */
const ACTIONS = ['route', 'ask'];

test('the eval cases are well-formed and cover every action', () => {
  expect(fixture.promptVersion).toBe(ROUTER_PROMPT_VERSION);
  const kinds = new Set(fixture.tasks.map(task => task.kind));
  const ids = new Set<string>();
  const cases = fixture.cases as Case[];
  expect(cases.length).toBeGreaterThanOrEqual(20);
  for (const item of cases) {
    expect(typeof item.id).toBe('string');
    expect(ids.has(item.id)).toBe(false);
    ids.add(item.id);
    expect(typeof item.text).toBe('string');
    expect(item.text.trim() || item.photo_text?.trim() || item.expect.action !== 'route').toBeTruthy();
    for (const action of [item.expect.action].flat()) expect(ACTIONS).toContain(action);
    if (item.expect.kind !== null) expect(kinds.has(item.expect.kind)).toBe(true);
    if (item.expect.taskId) expect(fixture.tasks.find(task => task.id === item.expect.taskId)?.kind).toBe(item.expect.kind);
  }
  const covered = new Set(cases.flatMap(item => [item.expect.action].flat()));
  expect([...covered].sort()).toEqual([...ACTIONS].sort());
  for (const task of fixture.tasks) {
    expect(typeof task.description).toBe('string');
    expect(task.fields.every(field => typeof field.key === 'string' && typeof field.label === 'string' && typeof field.required === 'boolean')).toBe(true);
  }
});

test('every case builds a valid request with the app builder', () => {
  const tasks: RouterTaskSpec[] = fixture.tasks.map(task => ({
    ...task,
    fields: task.fields.map(field => ({ ...field, kind: 'text' as const })),
  }));
  for (const item of fixture.cases as Case[]) {
    const { body } = buildRouterRequest({ tasks, text: item.text, photoText: item.photo_text, hasPhoto: item.has_photo, appLanguage: 'vi' });
    expect(readUser(body.messages[1].content).capture.text).toBeDefined();
  }
});

type IntentCase = {
  id: string;
  text: string;
  has_photo?: boolean;
  pending?: { question: string; note: string };
  previous?: { task_name: string; text: string; result: string };
  expect: { intent: string; action: string | null };
};

test('the intent cases are well-formed and cover all three intents and every kind of action', () => {
  expect(intentFixture.promptVersion).toBe(INTENT_PROMPT_VERSION);
  const cases = intentFixture.cases as IntentCase[];
  const ids = new Set(cases.map(item => item.id));
  expect(ids.size).toBe(cases.length);
  for (const item of cases) {
    expect(ROUTER_INTENTS).toContain(item.expect.intent);
    if (item.expect.intent === 'action') expect(ROUTER_ACTION_TYPES).toContain(item.expect.action);
    else expect(item.expect.action).toBeNull();
    if (item.expect.action === 'answer') expect(item.pending).toBeDefined();
    if (item.expect.action === 'correction') expect(item.previous && !item.pending).toBeTruthy();
    if (item.previous) expect(intentFixture.tasks.some(task => task.name === item.previous!.task_name)).toBe(true);
  }
  expect([...new Set(cases.map(item => item.expect.intent))].sort()).toEqual([...ROUTER_INTENTS].sort());
  expect([...new Set(cases.flatMap(item => (item.expect.action ? [item.expect.action] : [])))].sort()).toEqual([...ROUTER_ACTION_TYPES].sort());
});

test('every intent case builds a valid request with the app builder', () => {
  const tasks: RouterTaskSpec[] = intentFixture.tasks.map(task => ({ ...task, kind: 'note', fields: [] }));
  for (const item of intentFixture.cases as IntentCase[]) {
    const previous = item.previous && { taskId: tasks.find(task => task.name === item.previous!.task_name)!.id, text: item.previous.text, result: item.previous.result };
    const { body } = buildIntentRequest({ tasks, text: item.text, hasPhoto: item.has_photo, pending: item.pending, previous, appLanguage: 'vi' });
    const sent: any = parseHuman(INTENT_PROMPT, body.messages[1].content);
    expect(sent.message.text).toBe(item.text);
    expect(sent.pending).toEqual(item.pending ?? null);
    expect(sent.previous_capture).toEqual(item.previous ?? null);
  }
});
