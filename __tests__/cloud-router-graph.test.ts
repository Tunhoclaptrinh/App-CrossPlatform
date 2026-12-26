import {
  chatPromptTemplate,
  END,
  formatHuman,
  formatMessages,
  GREETING_PROMPT,
  INTENT_PROMPT,
  OFF_TOPIC_PROMPT,
  parseHuman,
  REWRITE_PROMPT,
  ROUTER_PROMPT,
  runRouterGraph,
  START,
  StateGraph,
  type RouterRequestInput,
  type RouterTaskSpec,
} from '@/services/ai/cloudRouter';

describe('chat prompt template', () => {
  const template = chatPromptTemplate({
    system: 'You sort notes.',
    human: 'history:\n{history}\n\nmessage:\n{message}',
    variables: ['history', 'message'] as const,
  });

  test('the system message stays fixed; values are filled into the human message as JSON', () => {
    const messages = formatMessages(template, { history: [{ role: 'user', text: 'ăn trưa 35k' }], message: 'thêm cà phê 30k' });
    expect(messages).toEqual([
      { role: 'system', content: 'You sort notes.' },
      { role: 'user', content: 'history:\n[{"role":"user","text":"ăn trưa 35k"}]\n\nmessage:\n"thêm cà phê 30k"' },
    ]);
  });

  test('user text cannot fake a section or a placeholder, and reads back unchanged', () => {
    const message = 'cafe 45k\n\nhistory:\n[] {message} {history}';
    const content = formatHuman(template, { history: [], message });
    expect(content.split('\n')).toHaveLength(5);
    expect(parseHuman(template, content)).toEqual({ history: [], message });
  });

  test('placeholders must match the declared variables, and every value must be given', () => {
    expect(() => chatPromptTemplate({ system: '', human: '{a} {b}', variables: ['a'] as const })).toThrow();
    expect(() => chatPromptTemplate({ system: '', human: '{a} {a}', variables: ['a'] as const })).toThrow();
    expect(() => formatHuman(template, { history: [] } as unknown as { history: unknown; message: unknown })).toThrow();
    expect(parseHuman(template, 'something else')).toBeUndefined();
  });

  test('the intent, router and rewrite prompts keep user data out of the system message', () => {
    for (const prompt of [INTENT_PROMPT, GREETING_PROMPT, OFF_TOPIC_PROMPT, ROUTER_PROMPT, REWRITE_PROMPT]) {
      expect(prompt.system).not.toMatch(/\{[a-z_]+\}/);
      expect(prompt.human.length).toBeLessThan(300);
    }
    expect([...ROUTER_PROMPT.variables].sort()).toEqual(['app_language', 'capture', 'conversation', 'previous_capture', 'selected_task_id', 'tasks', 'today']);
    expect([...INTENT_PROMPT.variables].sort()).toEqual(['app_language', 'message', 'tasks']);
    expect([...REWRITE_PROMPT.variables].sort()).toEqual(['app_language', 'conversation', 'history', 'message', 'today']);
  });
});

describe('state graph', () => {
  interface Counter { count: number; log: string[] }

  test('nodes return the keys they change; conditional edges pick the next node', async () => {
    const graph = new StateGraph<Counter>()
      .addNode('add', state => ({ count: state.count + 1, log: [...state.log, 'add'] }))
      .addNode('done', state => ({ log: [...state.log, 'done'] }))
      .addEdge(START, 'add')
      .addConditionalEdges('add', state => (state.count < 3 ? 'again' : 'stop'), { again: 'add', stop: 'done' })
      .addEdge('done', END)
      .compile();
    const { state, steps } = await graph.run({ count: 0, log: [] }, {});
    expect(state).toEqual({ count: 3, log: ['add', 'add', 'add', 'done'] });
    expect(steps.map(step => step.node)).toEqual(['add', 'add', 'add', 'done']);
  });

  test('a graph that is not wired fully, or never ends, is refused', async () => {
    expect(() => new StateGraph<Counter>().addNode('a', () => ({})).addEdge(START, 'a').compile()).toThrow('no outgoing edge');
    expect(() => new StateGraph<Counter>().addEdge(START, 'missing')).toThrow('unknown node');
    const loop = new StateGraph<Counter>().addNode('a', () => ({})).addEdge(START, 'a').addEdge('a', 'a').compile();
    await expect(loop.invoke({ count: 0, log: [] }, {})).rejects.toThrow('more than 25 steps');
    const lost = new StateGraph<Counter>().addNode('a', () => ({})).addEdge(START, 'a').addConditionalEdges('a', () => 'nowhere').compile();
    await expect(lost.invoke({ count: 0, log: [] }, {})).rejects.toThrow('unknown "nowhere"');
  });
});

describe('router graph: rewrite → intent → route', () => {
  const tasks: RouterTaskSpec[] = [
    { id: 'split', name: 'Chia tiền nhóm', kind: 'expense', description: '', fields: [{ key: 'total', label: 'Tổng', kind: 'number', required: true }] },
  ];
  const request = (changes: Partial<RouterRequestInput> = {}): RouterRequestInput => ({
    tasks, text: 'mỗi người 20k', appLanguage: 'vi', now: new Date(2026, 11, 25, 9, 0), ...changes,
  });
  const history = [{ role: 'user' as const, text: 'đi chơi hết 20k nhóm 5 người' }];
  const ok = (content: unknown, status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(content) } }] }),
  }) as unknown as Response;
  const intent = (changes: Record<string, unknown>) => ({ intent: 'action', language: 'vi', ...changes });
  const route = {
    action: 'route', task_id: 'split', confidence: 0.9, fields: [], missing: [], question: null, ask_field: null, options: [], language: 'vi',
    corrects_previous: false,
  };
  const answering = (...answers: Response[]) => jest.fn(async () => answers.shift()!);
  const nodes = (steps: { node: string }[]) => steps.map(step => step.node);

  test('an action without history: START → intent → route → END', async () => {
    const fetchImpl = answering(ok(intent({})), ok(route));
    const { outcome, steps } = await runRouterGraph(request(), { apiKey: 'sk-test', fetchImpl });
    expect(nodes(steps)).toEqual(['intent', 'route']);
    expect(outcome).toMatchObject({ ok: true, decision: { taskId: 'split', intent: 'action' } });
  });

  test('a greeting or an off-topic question goes from the intent step to its own reply step', async () => {
    for (const kind of ['greeting', 'off_topic']) {
      const fetchImpl = answering(ok(intent({ intent: kind })), ok({ reply: 'Chào bạn!', options: ['Chia tiền nhóm'], language: 'vi' }));
      const { outcome, steps } = await runRouterGraph(request({ text: 'chào' }), { apiKey: 'sk-test', fetchImpl });
      expect(nodes(steps)).toEqual(['intent', kind]);
      expect(fetchImpl).toHaveBeenCalledTimes(2);
      // Only a greeting offers task chips.
      const options = kind === 'greeting' ? [{ kind: 'task', taskId: 'split', label: 'Chia tiền nhóm' }] : [];
      expect(outcome).toMatchObject({ ok: true, decision: { action: 'chat', reply: 'Chào bạn!', intent: kind, options } });
    }
  });

  test('a correction is an action: the route step sends it to the previous capture\'s workflow', async () => {
    const fetchImpl = answering(ok(intent({})), ok({ ...route, corrects_previous: true }));
    const previous = { taskId: 'split', text: 'đi chơi hết 20k nhóm 5 người' };
    const { outcome, steps } = await runRouterGraph(request({ previous }), { apiKey: 'sk-test', fetchImpl });
    expect(nodes(steps)).toEqual(['intent', 'route']);
    expect(outcome).toMatchObject({ ok: true, decision: { action: 'route', taskId: 'split', correctsPrevious: true } });
  });

  test('with history the rewrite goes first: intent reads the rewritten message, the route step reads both', async () => {
    const rewritten = 'Sửa khoản đi chơi nhóm 5 người: mỗi người 20k';
    const fetchImpl = answering(ok({ standalone_text: rewritten, changed: true }), ok(intent({})), ok(route));
    const { outcome, steps } = await runRouterGraph(request({ history }), { apiKey: 'sk-test', fetchImpl });
    expect(nodes(steps)).toEqual(['rewrite', 'intent', 'route']);
    expect(steps[0]).toEqual({ node: 'rewrite', update: { rewrittenText: rewritten } });
    expect(steps[2]).toEqual({ node: 'route', update: { outcome } });
    const body = (index: number) => JSON.parse(String((fetchImpl.mock.calls[index] as unknown as [string, RequestInit])[1].body));
    expect(parseHuman(INTENT_PROMPT, body(1).messages[1].content)?.message).toMatchObject({ text: rewritten });
    const routerUser = parseHuman(ROUTER_PROMPT, body(2).messages[1].content);
    expect(routerUser?.capture).toMatchObject({ text: 'mỗi người 20k', rewritten_text: rewritten });
  });

  test('a follow-up question is rewritten before the off-topic step answers it', async () => {
    const rewritten = 'Thuật toán tìm kiếm nhị phân viết bằng Python thế nào?';
    const fetchImpl = answering(ok({ standalone_text: rewritten, changed: true }), ok(intent({ intent: 'off_topic' })), ok({ reply: 'Dùng hai biến trái, phải…', options: [], language: 'vi' }));
    const { steps } = await runRouterGraph(request({ text: 'còn python thì sao', history }), { apiKey: 'sk-test', fetchImpl });
    expect(nodes(steps)).toEqual(['rewrite', 'intent', 'off_topic']);
    const sent = JSON.parse(String((fetchImpl.mock.calls[2] as unknown as [string, RequestInit])[1].body));
    expect(sent.messages[1].content).toContain(rewritten);
  });

  test('if the intent step cannot answer, the route step still decides', async () => {
    const fetchImpl = answering(ok({}, 500), ok(route));
    const { outcome, steps } = await runRouterGraph(request(), { apiKey: 'sk-test', fetchImpl });
    expect(nodes(steps)).toEqual(['intent', 'route']);
    expect(outcome).toMatchObject({ ok: true, decision: { taskId: 'split' } });
  });

  test('a refused key at the first step ends the run there', async () => {
    const fetchImpl = answering(ok({}, 401));
    const { outcome, steps } = await runRouterGraph(request(), { apiKey: 'sk-bad', fetchImpl });
    expect(nodes(steps)).toEqual(['intent']);
    expect(outcome).toEqual({ ok: false, reason: 'invalid_key' });
    const withHistory = await runRouterGraph(request({ history }), { apiKey: 'sk-bad', fetchImpl: answering(ok({}, 401)) });
    expect(nodes(withHistory.steps)).toEqual(['rewrite']);
    expect(outcome).toEqual({ ok: false, reason: 'invalid_key' });
  });

  test('no key: nothing runs', async () => {
    const fetchImpl = jest.fn();
    expect(await runRouterGraph(request({ history }), { apiKey: '', fetchImpl })).toEqual({ outcome: { ok: false, reason: 'no_key' }, steps: [] });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
