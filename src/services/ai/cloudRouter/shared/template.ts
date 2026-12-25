export interface ChatPromptTemplate<V extends string> {
  system: string;
  human: string;
  variables: readonly V[];
}

export interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

const PLACEHOLDER = /\{([a-z_]+)\}/g;

export function chatPromptTemplate<V extends string>(template: ChatPromptTemplate<V>): ChatPromptTemplate<V> {
  const found = [...template.human.matchAll(PLACEHOLDER)].map(match => match[1]);
  const declared = [...template.variables].sort();
  if (found.length !== new Set(found).size || [...found].sort().join() !== declared.join()) {
    throw new Error(`chatPromptTemplate: placeholders ${found.join(', ')} do not match ${declared.join(', ')}`);
  }
  return template;
}

export function formatHuman<V extends string>(template: ChatPromptTemplate<V>, values: Record<V, unknown>): string {
  return template.human.replace(PLACEHOLDER, (_whole, name: string) => {
    if (!Object.prototype.hasOwnProperty.call(values, name)) throw new Error(`formatHuman: no value for {${name}}`);
    return JSON.stringify((values as Record<string, unknown>)[name] ?? null);
  });
}

export function formatMessages<V extends string>(template: ChatPromptTemplate<V>, values: Record<V, unknown>): ChatMessage[] {
  return [
    { role: 'system', content: template.system },
    { role: 'user', content: formatHuman(template, values) },
  ];
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function parseHuman<V extends string>(template: ChatPromptTemplate<V>, content: string): Record<V, unknown> | undefined {
  const names: string[] = [];
  const pattern = template.human
    .split(PLACEHOLDER)
    .map((part, index) => {
      if (index % 2 === 0) return escapeRegExp(part);
      names.push(part);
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
