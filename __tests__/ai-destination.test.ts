import { defaultAiConnection } from '@/screens/QuickTaskEditor/aiDestination';
import type { AutomationConnection } from '@/types/evesense';

const connection = (id: string, provider: AutomationConnection['provider']) =>
  ({ id, provider } as AutomationConnection);

test('a new AI task preselects only a server that can run the bundled workflows', () => {
  const all = [connection('m', 'make'), connection('g', 'gateway'), connection('n', 'n8n')];
  expect(defaultAiConnection('utility_bill', all)).toBe('n');
  expect(defaultAiConnection('utility_bill', all.slice(0, 2))).toBe('g');
  expect(defaultAiConnection('utility_bill', all.slice(0, 1))).toBeUndefined();
  expect(defaultAiConnection('expense', all)).toBeUndefined();
});
