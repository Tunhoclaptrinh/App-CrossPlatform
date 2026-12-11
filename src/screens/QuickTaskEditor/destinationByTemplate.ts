import type { AutomationConnection } from '@/types/evesense';

export type WebhookProvider = 'make' | 'n8n';

/** `templateProviders` returns display names; map them to connection kinds. */
export function providerIdsOf(names: string[]): WebhookProvider[] {
  const ids = new Set<WebhookProvider>();
  names.forEach(name => {
    if (name === 'n8n') ids.add('n8n');
    else if (name === 'Make.com' || name === 'make') ids.add('make');
  });
  return Array.from(ids);
}

/** `hook.*.make.com` (and any make.com host) is a Make webhook. */
export function isMakeHost(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'make.com' || host.endsWith('.make.com');
  } catch {
    return false;
  }
}

/**
 * Kind of connection a pasted webhook becomes: the template decides when it
 * ships for one kind only; otherwise the host; `undefined` means ask the user.
 */
export function webhookProviderFor(
  templateProviderNames: string[],
  url: string,
): WebhookProvider | undefined {
  const ids = providerIdsOf(templateProviderNames);
  if (ids.length === 1) return ids[0];
  if (isMakeHost(url)) return 'make';
  return undefined;
}

/**
 * Default destination for a task with no own connection: a connection whose
 * kind the template ships for. Never an arbitrary first connection.
 */
export function connectionForTemplate(
  templateProviderNames: string[],
  connections: AutomationConnection[],
): AutomationConnection | undefined {
  const ids = providerIdsOf(templateProviderNames);
  return connections.find(item => (ids as string[]).includes(item.provider));
}
