#!/usr/bin/env node
/**
 * Prompt check for the intent step (step 04, GPT-4o mini): greeting, off_topic or action.
 *
 *   OPENAI_API_KEY=sk-... node scripts/eval-intent.mjs
 *
 * Sends every case in __tests__/fixtures/intent-cases.json with the app's intent prompt,
 * model and strict schema, then prints a pass/fail table. It only calls OpenAI: no Make or
 * n8n workflow is called. Without OPENAI_API_KEY it says so and exits 0.
 * The request mirrors buildIntentRequest in 05-intent/2-request.ts; keep the two in step.
 */
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const apiKey = process.env.OPENAI_API_KEY?.trim();
if (!apiKey) {
  console.log('OPENAI_API_KEY is not set: nothing sent. Set it to run the intent prompt check.');
  process.exit(0);
}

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

const dir = join(root, 'src/services/ai/cloudRouter');
const { INTENT_PROMPT, INTENT_PROMPT_VERSION } = await import(join(dir, '05-intent/1-prompt.ts'));
const { INTENT_RESPONSE_SCHEMA } = await import(join(dir, '05-intent/3-schema.ts'));
const { formatMessages } = await import(join(dir, 'shared/template.ts'));
const fixture = JSON.parse(readFileSync(join(root, '__tests__/fixtures/intent-cases.json'), 'utf8'));

const today = new Date().toISOString().slice(0, 10);
const tasks = fixture.tasks.map(task => ({ name: task.name, description: task.description.slice(0, 200) }));

const body = item => ({
  model: 'gpt-4o-mini',
  temperature: 0,
  max_tokens: 40,
  response_format: { type: 'json_schema', json_schema: INTENT_RESPONSE_SCHEMA },
  messages: formatMessages(INTENT_PROMPT, {
    app_language: 'vi',
    tasks,
    message: { text: item.text, photo_text: '', has_photo: Boolean(item.has_photo), has_audio: false },
  }),
});

const rows = [];
let input = 0;
let output = 0;
for (const item of fixture.cases) {
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body(item)),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      rows.push({ item, pass: false, got: `HTTP ${response.status}` });
      continue;
    }
    const json = await response.json();
    input += json.usage?.prompt_tokens ?? 0;
    output += json.usage?.completion_tokens ?? 0;
    const answer = JSON.parse(json.choices?.[0]?.message?.content ?? 'null');
    rows.push({ item, pass: answer.intent === item.expect.intent, got: answer.intent });
  } catch (error) {
    rows.push({ item, pass: false, got: error.message });
  }
}

const width = Math.max(...rows.map(row => row.item.id.length));
console.log(`Intent prompt ${INTENT_PROMPT_VERSION} · gpt-4o-mini · ${today}\n`);
for (const { item, pass, got } of rows) {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${item.id.padEnd(width)}  want ${item.expect.intent}  got ${got}`);
}
const passed = rows.filter(row => row.pass).length;
const cost = (input * 0.15 + output * 0.6) / 1_000_000;
console.log(`\n${passed}/${rows.length} passed · ${input} input + ${output} output tokens ≈ $${cost.toFixed(4)}`);
process.exit(passed === rows.length ? 0 : 1);
