#!/usr/bin/env node
/**
 * Prompt check for the cloud intake router (GPT-4o mini).
 *
 *   OPENAI_API_KEY=sk-... node scripts/eval-router.mjs
 *
 * Sends every case in __tests__/fixtures/router-cases.json with the same
 * system prompt, model and strict schema as the app, then prints a pass/fail
 * table. Without OPENAI_API_KEY it only says so and exits 0. Each run costs a
 * few cents at most on the user's own OpenAI account.
 *
 * The prompt comes from src/services/ai/cloudRouter/05-route/1-prompt/ (one file per
 * section, joined in prompt/index.ts) and the schema from schema.ts. Node
 * 22.18+ / 23.6+ reads TypeScript without a build step; a small resolve hook
 * lets it follow the app's extensionless imports. The request body
 * below mirrors buildRouterRequest in 05-route/2-request.ts; keep the two in step.
 */
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const apiKey = process.env.OPENAI_API_KEY?.trim();
if (!apiKey) {
  console.log('OPENAI_API_KEY is not set: nothing sent. Set it to run the router prompt check.');
  process.exit(0);
}

// The app imports './1-role' and './2-actions'; Node needs './1-role.ts' and './2-actions/index.ts'.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts')) {
      const base = fileURLToPath(new URL(specifier, context.parentURL));
      const file = [`${base}.ts`, join(base, 'index.ts')].find(existsSync);
      if (file) return nextResolve(pathToFileURL(file).href, context);
    }
    return nextResolve(specifier, context);
  },
});

let ROUTER_MODEL, ROUTER_PROMPT_VERSION, ROUTER_PROMPT, routerResponseSchema, formatMessages;
try {
  ({ ROUTER_MODEL, ROUTER_PROMPT_VERSION, ROUTER_PROMPT } = await import(join(root, 'src/services/ai/cloudRouter/05-route/1-prompt/index.ts')));
  ({ formatMessages } = await import(join(root, 'src/services/ai/cloudRouter/shared/template.ts')));
  ({ routerResponseSchema } = await import(join(root, 'src/services/ai/cloudRouter/05-route/3-schema.ts')));
} catch (error) {
  console.error('Could not load the router prompt. Use Node 22.18+ or 23.6+ (TypeScript type stripping).', error.message);
  process.exit(1);
}
const fixture = JSON.parse(readFileSync(join(root, '__tests__/fixtures/router-cases.json'), 'utf8'));
if (fixture.promptVersion !== ROUTER_PROMPT_VERSION) {
  console.warn(`Note: the cases were written for prompt ${fixture.promptVersion}, the app uses ${ROUTER_PROMPT_VERSION}.`);
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = value => String(value).padStart(2, '0');
const now = new Date();
const today = { date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, weekday: WEEKDAYS[now.getDay()] };
// Same masking as maskSensitive in captureText.ts.
const mask = text => text.replace(/(?<![\d.,])(?:\d[ -]?){8,18}\d(?![\d.,])/g, run => `••••${run.replace(/\D/g, '').slice(-3)}`);
// Same shape as routerUserPayload: each task's "when to use" description, masked and capped at 200.
const tasks = fixture.tasks.map(task => ({
  id: task.id,
  name: task.name,
  kind: task.kind,
  description: mask((task.description ?? '').trim()).slice(0, 200),
  fields: task.fields.map(field => ({ key: field.key, label: field.label, required: field.required })),
}));

function body(item) {
  const user = {
    today,
    app_language: item.app_language ?? 'vi',
    tasks,
    selected_task_id: item.selected_task_id ?? null,
    capture: {
      text: mask(item.text ?? ''),
      photo_text: mask(item.photo_text ?? ''),
      has_photo: Boolean(item.has_photo),
      has_audio: Boolean(item.has_audio),
      rewritten_text: item.rewritten_text ?? null,
    },
    conversation: item.conversation ?? [],
    previous_capture: item.previous_capture ?? null,
  };
  return {
    model: ROUTER_MODEL,
    temperature: 0,
    max_tokens: 400,
    response_format: { type: 'json_schema', json_schema: routerResponseSchema(fixture.tasks.map(task => task.id)) },
    // Same template as the app: fixed system rules, the values filled into the human message.
    messages: formatMessages(ROUTER_PROMPT, user),
  };
}

async function ask(item) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body(item)),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) return { error: `HTTP ${response.status}` };
  const json = await response.json();
  const answer = JSON.parse(json.choices?.[0]?.message?.content ?? 'null');
  return { answer, tokens: json.usage };
}

const rows = [];
let input = 0;
let output = 0;
for (const item of fixture.cases) {
  const actions = [item.expect.action].flat();
  try {
    const { answer, error, tokens } = await ask(item);
    if (error) {
      rows.push({ id: item.id, pass: false, got: error });
      continue;
    }
    input += tokens?.prompt_tokens ?? 0;
    output += tokens?.completion_tokens ?? 0;
    const kind = fixture.tasks.find(task => task.id === answer.task_id)?.kind ?? null;
    // A case may also name the exact task (two tasks of one kind, told apart by their descriptions).
    const taskId = item.expect.taskId ?? item.taskId;
    const pass = actions.includes(answer.action) &&
      (item.expect.kind === null || kind === item.expect.kind) &&
      (!taskId || answer.task_id === taskId);
    const said = answer.question ?? answer.reply ?? '';
    rows.push({ id: item.id, pass, got: `${answer.action}/${taskId ? answer.task_id ?? '-' : kind ?? '-'} ${answer.confidence}`, said: said.slice(0, 60) });
  } catch (error) {
    rows.push({ id: item.id, pass: false, got: error.message });
  }
}

const width = Math.max(...rows.map(row => row.id.length));
console.log(`Router prompt ${ROUTER_PROMPT_VERSION} · ${ROUTER_MODEL} · ${today.date}\n`);
for (const row of rows) {
  const expected = fixture.cases.find(item => item.id === row.id).expect;
  console.log(`${row.pass ? 'PASS' : 'FAIL'}  ${row.id.padEnd(width)}  want ${[expected.action].flat().join('|')}/${expected.taskId ?? expected.kind ?? '*'}  got ${row.got}${row.said ? `  "${row.said}"` : ''}`);
}
const passed = rows.filter(row => row.pass).length;
// gpt-4o-mini: about $0.15 per 1M input tokens and $0.60 per 1M output tokens.
const cost = (input * 0.15 + output * 0.6) / 1_000_000;
console.log(`\n${passed}/${rows.length} passed · ${input} input + ${output} output tokens ≈ $${cost.toFixed(4)}`);
process.exit(passed === rows.length ? 0 : 1);
