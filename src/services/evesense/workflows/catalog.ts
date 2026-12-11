import { z } from 'zod';
import type { AutomationConnection } from '@/types/evesense';
import { classifyEndpoint } from '@/services/security/endpoint';
import { utf8ByteLength } from '../payloadLimits';
import bundled from './catalog.snapshot.json';

const input = z.enum(['text', 'image', 'files']);
const label = (max: number) => {
  const text = z.string().max(max).refine(value =>
    value.trim().length > 0 &&
    Array.from(value).every(character => {
      const code = character.charCodeAt(0);
      return code >= 32 || [9, 10, 13].includes(code);
    }),
  );
  return z.object({ vi: text, en: text }).strict();
};
const path = z
  .string()
  .max(240)
  .refine(
    value =>
      /^(deploy\/(make|n8n)\/|docs\/)[A-Za-z0-9_./-]+$/.test(value) &&
      !value.split('/').some(part => !part || part === '..' || part === '.'),
  );
const manifest = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().regex(/^[a-z][a-z0-9-]{2,63}$/),
    version: z.string().max(32).regex(/^\d+\.\d+\.\d+$/),
    name: label(100),
    summary: label(500),
    category: z.enum([
      'expense',
      'inventory',
      'calendar',
      'incident',
      'archive',
      'assistant',
      'router',
    ]),
    provider: z.enum(['make', 'n8n', 'gateway', 'device']),
    readiness: z.enum(['available', 'setup_required', 'experimental']),
    templateId: z
      .string()
      .max(80)
      .regex(/^[a-z][a-z0-9_]+$/),
    inputs: z.array(input).min(1).max(3),
    requiredInputs: z.array(input).max(3),
    inputPolicy: z.enum(['all_required', 'any_supported']),
    outputs: z
      .array(
        z.enum([
          'sheets_row',
          'drive_file',
          'calendar_event',
          'slack_message',
          'email',
          'ai_reply',
          'local_archive',
        ]),
      )
      .min(1)
      .max(10),
    requirements: z.array(z.string().regex(/^[a-z][a-z0-9_]{1,39}$/)).max(20),
    reviewRequired: z.boolean(),
    offlineSupported: z.boolean(),
    model: z
      .object({
        execution: z.enum([
          'builtin_rules',
          'external_workflow',
          'on_device_model',
        ]),
        capabilities: z
          .array(z.enum(['text', 'image', 'audio']))
          .min(1)
          .max(3),
        configurable: z.boolean(),
      })
      .strict(),
    artifact: z
      .object({
        path: path.refine(value => value.endsWith('.json')),
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
      })
      .strict()
      .optional(),
    guidePath: path.refine(value => value.endsWith('.md')),
    setup: z.array(label(400)).min(1).max(12),
  })
  .strict()
  .superRefine((value, context) => {
    const invalid =
      [
        value.inputs,
        value.requiredInputs,
        value.outputs,
        value.requirements,
        value.model.capabilities,
      ].some(items => new Set(items).size !== items.length) ||
      value.requiredInputs.some(kind => !value.inputs.includes(kind)) ||
      (!value.reviewRequired &&
        value.outputs.some(output => output !== 'ai_reply')) ||
      (value.offlineSupported &&
        (value.provider !== 'device' ||
          value.model.execution === 'external_workflow')) ||
      (value.readiness === 'available' &&
        (value.provider !== 'device' ||
          !value.offlineSupported ||
          value.model.execution !== 'builtin_rules')) ||
      (['make', 'n8n'].includes(value.provider) && !value.artifact) ||
      (value.artifact &&
        !value.artifact.path.startsWith(`deploy/${value.provider}/workflows/`));
    if (invalid)
      context.addIssue({ code: 'custom', message: 'invalidWorkflowManifest' });
  });
const catalogSchema = z
  .object({
    schemaVersion: z.literal(1),
    revision: z.string().regex(/^[a-f0-9]{64}$/),
    workflows: z.array(manifest).min(1).max(100),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      new Set(value.workflows.map(item => item.id)).size !==
      value.workflows.length
    )
      context.addIssue({ code: 'custom', message: 'duplicateWorkflow' });
  });
export type WorkflowCatalog = z.infer<typeof catalogSchema>;
export type WorkflowManifest = WorkflowCatalog['workflows'][number];
export function parseWorkflowCatalog(value: unknown): WorkflowCatalog {
  return catalogSchema.parse(value);
}
export function bundledWorkflowCatalog(): WorkflowCatalog {
  return parseWorkflowCatalog(bundled);
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
export function filterWorkflows(
  catalog: WorkflowCatalog,
  query: string,
  provider = 'all',
) {
  const q = normalize(query.trim());
  return catalog.workflows.filter(
    item =>
      (provider === 'all' || item.provider === provider) &&
      (!q ||
        normalize(
          `${item.name.vi} ${item.name.en} ${item.summary.vi} ${
            item.summary.en
          } ${item.requirements.join(' ')}`,
        ).includes(q)),
  );
}

const isAllowedEndpoint = (url: string) =>
  ['https', 'lan-http'].includes(classifyEndpoint(url));

export function catalogEndpoint(connection: AutomationConnection): string {
  if (connection.provider !== 'gateway')
    throw new Error('catalogGatewayRequired');
  const url = new URL(connection.webhookUrl);
  // Same rule as sending (FR-PRV-03): HTTPS, or plain HTTP to a private network.
  if (url.username || url.password || !isAllowedEndpoint(connection.webhookUrl))
    throw new Error('catalogInvalidEndpoint');
  let pathname: string;
  if (url.pathname === '/' || url.pathname === '')
    pathname = '/v1/workflows/catalog';
  else if (url.pathname.endsWith('/v1/tasks/dispatch'))
    pathname = url.pathname.replace(
      /\/v1\/tasks\/dispatch$/,
      '/v1/workflows/catalog',
    );
  else throw new Error('catalogInvalidEndpoint');
  // Checked again on the exact address requested: React Native's URL can misread a host.
  const target = `${url.origin}${pathname}`;
  if (!isAllowedEndpoint(target)) throw new Error('catalogInvalidEndpoint');
  return target;
}

/** User-initiated public metadata read. Never forwards saved auth keys or webhook payloads. */
export async function fetchWorkflowCatalog(
  connection: AutomationConnection,
  signal?: AbortSignal,
) {
  const url = catalogEndpoint(connection);
  if (signal?.aborted) throw new Error('catalogCancelled');
  const abort = new AbortController();
  const cancel = () => abort.abort();
  signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 8000);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      signal: abort.signal,
    });
    if (!response.ok) throw new Error('catalogUnavailable');
    if (response.url && new URL(response.url).origin !== new URL(url).origin)
      throw new Error('catalogInvalidEndpoint');
    const length = response.headers.get('content-length');
    if (length && (!/^\d+$/.test(length) || Number(length) > 512 * 1024))
      throw new Error('catalogTooLarge');
    const text = await response.text();
    if (text.length > 512 * 1024 || utf8ByteLength(text) > 512 * 1024)
      throw new Error('catalogTooLarge');
    if (abort.signal.aborted) throw new Error('catalogCancelled');
    return parseWorkflowCatalog(JSON.parse(text));
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
