/**
 * Chat prompt templates, in the style of LangChain's ChatPromptTemplate: a
 * fixed system message (the rules) and a human message with {placeholders}.
 *
 * Only the human message is filled in, so the rules never contain user text
 * and stay identical between calls (OpenAI caches them). Every value is
 * written as JSON: strings get quotes and escaped newlines, so a user cannot
 * fake another section such as "history:" inside their message. Filling is a
 * single pass, so a "{message}" typed by the user is never filled again.
 *
 * This file imports nothing, so scripts can load it with plain Node.
 */

export interface ChatPromptTemplate<V extends string> {
  system: string;
  human: string;
  /** The placeholders `human` must contain, each exactly once. */
  variables: readonly V[];
}

export interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

const PLACEHOLDER = /\{([a-z_]+)\}/g;

/** Declares a template and checks that `human` uses exactly the declared placeholders. */
export function chatPromptTemplate<V extends string>(template: ChatPromptTemplate<V>): ChatPromptTemplate<V> {
  const found = [...template.human.matchAll(PLACEHOLDER)].map(match => match[1]);
  const declared = [...template.variables].sort();
  if (found.length !== new Set(found).size || [...found].sort().join() !== declared.join()) {
    throw new Error(`chatPromptTemplate: placeholders ${found.join(', ')} do not match ${declared.join(', ')}`);
  }
  return template;
}

/** The human message with every placeholder replaced by its value as JSON. */
export function formatHuman<V extends string>(template: ChatPromptTemplate<V>, values: Record<V, unknown>): string {
  return template.human.replace(PLACEHOLDER, (_whole, name: string) => {
    if (!Object.prototype.hasOwnProperty.call(values, name)) throw new Error(`formatHuman: no value for {${name}}`);
    return JSON.stringify((values as Record<string, unknown>)[name] ?? null);
  });
}

/** The two messages sent to the model: the fixed system prompt, then the filled human message. */
export function formatMessages<V extends string>(template: ChatPromptTemplate<V>, values: Record<V, unknown>): ChatMessage[] {
  return [
    { role: 'system', content: template.system },
    { role: 'user', content: formatHuman(template, values) },
  ];
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The values back out of a filled human message (for tests, logs and the
 * prompt check script). Undefined when the text does not follow the template.
 */
export function parseHuman<V extends string>(template: ChatPromptTemplate<V>, content: string): Record<V, unknown> | undefined {
  const names: string[] = [];
  const pattern = template.human
    .split(PLACEHOLDER)
    .map((part, index) => {
      if (index % 2 === 0) return escapeRegExp(part);
      names.push(part);
      // A JSON value never spans a raw newline, so it ends at the next literal part.
      return '(.*?)';
    })
    .join('');
  const match = new RegExp(`^${pattern}$`).exec(content);
  if (!match) return undefined;
  try {
    return Object.fromEntries(names.map((name, index) => [name, JSON.parse(match[index + 1])])) as Record<V, unknown>;
  } catch {
    return undefined;
  }
}
