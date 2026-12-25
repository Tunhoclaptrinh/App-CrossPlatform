import { defaultAiConnection } from '@/screens/QuickTaskEditor/aiDestination';
import type { AutomationConnection } from '@/types/evesense';

const connection = (id: string, provider: AutomationConnection['provider']) =>
  ({ id, provider } as AutomationConnection);

test('a new AI task preselects only a Gateway, never a single-workflow n8n webhook', () => {
  const all = [connection('m', 'make'), connection('n', 'n8n'), connection('g', 'gateway')];
  expect(defaultAiConnection('utility_bill', all)).toBe('g');
  expect(defaultAiConnection('utility_bill', all.slice(0, 2))).toBeUndefined();
  expect(defaultAiConnection('utility_bill', all.slice(0, 1))).toBeUndefined();
  expect(defaultAiConnection('expense', all)).toBeUndefined();
});
