import { webhookHost } from '@/screens/EveSenseSettings/components/ConnectionOverview/ConnectionOverview';

test('a connection card shows the host only, never the secret path or credentials', () => {
  expect(webhookHost('https://hook.eu2.make.com/SECRETPATH?token=1')).toBe('hook.eu2.make.com');
  expect(webhookHost('http://user:pass@10.0.2.2:4000/v1/tasks')).toBe('10.0.2.2:4000');
  expect(webhookHost('')).toBe('');
});
