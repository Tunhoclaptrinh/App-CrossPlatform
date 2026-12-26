import { PRACTICAL_TEMPLATE_IDS } from '@/constants/practicalTemplates';
import {
  bundledWorkflowCatalog,
  catalogEndpoint,
  fetchWorkflowCatalog,
  filterWorkflows,
  parseWorkflowCatalog,
} from '@/services/evesense/workflows/catalog';
import type { AutomationConnection } from '@/types/evesense';

const gateway: AutomationConnection = {
  id: 'qa-gateway',
  name: 'QA Gateway',
  provider: 'gateway',
  webhookUrl: 'https://example.test/team/v1/tasks/dispatch?token=not-forwarded',
  authHeaderKey: 'x-private-key',
  authHeaderValue: 'not-forwarded',
  createdAt: '2026-11-05T00:00:00.000Z',
  updatedAt: '2026-11-05T00:00:00.000Z',
};
const response = (data: unknown, url = 'https://example.test/team/v1/workflows/catalog') => {
  const result = new Response(JSON.stringify(data), { status: 200 });
  Object.defineProperty(result, 'url', { value: url });
  return result;
};
afterEach(() => jest.restoreAllMocks());
test('bundled catalog works offline, contains the Make blueprints, the AI workflows and truthful local workflow', () => {
  const data = bundledWorkflowCatalog();
  expect(data.workflows.filter(item => item.artifact && item.provider === 'make')).toHaveLength(13);
  for (const id of ['shake-memory', 'voice-conversation', 'speaker-expense']) {
    expect(data.workflows.find(item => item.id === id)).toMatchObject({
      provider: 'make', readiness: 'setup_required', reviewRequired: true,
      offlineSupported: false,
    });
  }
  const ai = filterWorkflows(data, '', 'n8n');
  expect(ai.map(item => item.templateId).sort()).toEqual([...PRACTICAL_TEMPLATE_IDS].sort());
  expect(ai.every(item => item.readiness === 'setup_required' && item.reviewRequired)).toBe(true);
  expect(
    data.workflows.find(item => item.id === 'local-journal'),
  ).toMatchObject({ offlineSupported: true, readiness: 'available' });
  expect(
    data.workflows.find(item => item.id === 'expense-evidence')?.readiness,
  ).toBe('setup_required');
  expect(
    filterWorkflows(data, 'MINH CHUNG', 'make').map(item => item.id),
  ).toContain('expense-evidence');
  expect(filterWorkflows(data, '', 'device')).toHaveLength(1);
});
test('rejects protocol drift, duplicate IDs, executable fields and Cloud workflows claiming local readiness', () => {
  const probes: Array<
    (data: ReturnType<typeof bundledWorkflowCatalog>) => void
  > = [
    data => {
      data.workflows.push(data.workflows[0]);
    },
    data => {
      Object.assign(data, { schemaVersion: 2 });
    },
    data => {
      Object.assign(data.workflows[0], { run: 'untrusted script' });
    },
    data => {
      data.workflows.find(item => item.provider === 'make')!.readiness =
        'available';
    },
    data => {
      data.workflows.find(item => item.artifact)!.artifact!.path =
        'deploy/make/../../private.json';
    },
    data => {
      data.workflows.find(item => item.id === 'expense-evidence')!.reviewRequired = false;
    },
    data => { data.workflows[0].name.vi = ' '; },
    data => { data.workflows[0].name.en = 'x'.repeat(101); },
    data => { data.workflows[0].setup[0].vi = 'x'.repeat(401); },
  ];
  for (const mutate of probes) {
    const data = bundledWorkflowCatalog();
    mutate(data);
    expect(() => parseWorkflowCatalog(data)).toThrow();
  }
});
test('derives only an explicit Gateway catalog endpoint, strips queries, and preserves deployment prefixes', () => {
  expect(catalogEndpoint(gateway)).toBe(
    'https://example.test/team/v1/workflows/catalog',
  );
  expect(() => catalogEndpoint({ ...gateway, provider: 'make' })).toThrow(
    'catalogGatewayRequired',
  );
  expect(() =>
    catalogEndpoint({
      ...gateway,
      webhookUrl: 'https://user:password@example.test/',
    }),
  ).toThrow('catalogInvalidEndpoint');
  expect(() =>
    catalogEndpoint({
      ...gateway,
      webhookUrl: 'https://example.test/unknown-dispatch',
    }),
  ).toThrow('catalogInvalidEndpoint');
  expect(
    catalogEndpoint({ ...gateway, webhookUrl: 'http://192.168.1.25:4000/v1/tasks/dispatch' }),
  ).toBe('http://192.168.1.25:4000/v1/workflows/catalog');
  for (const webhookUrl of ['http://example.test/', 'http://example.test#@10.0.0.1']) {
    expect(() => catalogEndpoint({ ...gateway, webhookUrl })).toThrow(
      'catalogInvalidEndpoint',
    );
  }
});
test('public metadata fetch never forwards connection keys, cookie credentials or task payloads', async () => {
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(response(bundledWorkflowCatalog()));
  expect(
    (await fetchWorkflowCatalog(gateway)).workflows.length,
  ).toBeGreaterThan(0);
  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe('https://example.test/team/v1/workflows/catalog');
  expect(options).toMatchObject({
    method: 'GET',
    credentials: 'omit',
    headers: { Accept: 'application/json' },
  });
  expect(options?.body).toBeUndefined();
  expect(JSON.stringify(options)).not.toContain('not-forwarded');
});
test('rejects oversized content and cross-origin responses before accepting catalog data', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch');
  const oversized = response({});
  oversized.headers.set('content-length', '999999999');
  fetch.mockResolvedValueOnce(oversized);
  await expect(fetchWorkflowCatalog(gateway)).rejects.toThrow(
    'catalogTooLarge',
  );
  fetch.mockResolvedValueOnce(response('đ'.repeat(270000)));
  await expect(fetchWorkflowCatalog(gateway)).rejects.toThrow('catalogTooLarge');
  fetch.mockResolvedValueOnce(response({}, 'https://another.example/catalog'));
  await expect(fetchWorkflowCatalog(gateway)).rejects.toThrow(
    'catalogInvalidEndpoint',
  );
});
test('cancelled read does not initiate a request or modify the bundled snapshot', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch');
  const before = bundledWorkflowCatalog();
  const abort = new AbortController();
  abort.abort();
  await expect(fetchWorkflowCatalog(gateway, abort.signal)).rejects.toThrow(
    'catalogCancelled',
  );
  expect(fetch).not.toHaveBeenCalled();
  expect(bundledWorkflowCatalog()).toEqual(before);
});
