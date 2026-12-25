import { routerUserPayload, validateRouterResponse, type RouterTaskSpec } from '@/services/ai/cloudRouter';
import { buildCapturePayload } from '@/screens/EveSenseHome/captureSend';

const tasks: RouterTaskSpec[] = [
  { id: 'split', name: 'Chia tiền nhóm', kind: 'expense', description: '', fields: [{ key: 'amount', label: 'Số tiền', required: true, kind: 'number' }] },
  { id: 'todo', name: 'Việc cần làm', kind: 'todo', description: '', fields: [] },
];
const raw = (changes: Record<string, unknown>) => ({
  action: 'route', task_id: 'todo', confidence: 0.9, fields: [{ key: 'amount', value: '20000', evidence: '20k' }], missing: [],
  question: null, ask_field: null, options: [], reply: null, language: 'vi', ...changes,
});
const ctx = { tasks, sources: ['khong phai, moi nguoi 20k'], appLanguage: 'vi' as const };

test('the previous capture is sent only for a task that exists', () => {
  const base = { tasks, text: 'khong phai', appLanguage: 'vi' as const };
  expect(routerUserPayload({ ...base, previous: { taskId: 'split', text: 'het 20k nhom 5 nguoi', result: 'Đã ghi' } }).previous_capture)
    .toEqual({ task_id: 'split', text: 'het 20k nhom 5 nguoi', result: 'Đã ghi' });
  expect(routerUserPayload({ ...base, previous: { taskId: 'gone', text: 'x' } }).previous_capture).toBeNull();
  expect(routerUserPayload(base).previous_capture).toBeNull();
});

test('a correction goes to the previous task with no fields; without a previous capture the flag is ignored', () => {
  expect(validateRouterResponse(raw({ corrects_previous: true }), { ...ctx, previousTaskId: 'split' })).toMatchObject({
    action: 'route', taskId: 'split', confidence: 1, fields: [], correctsPrevious: true,
  });
  const plain = validateRouterResponse(raw({ corrects_previous: true }), ctx);
  expect(plain?.correctsPrevious).toBeUndefined();
  expect(plain?.taskId).toBe('todo');
  // A greeting is never a correction.
  expect(validateRouterResponse(raw({ action: 'chat', reply: 'Chào bạn', corrects_previous: true }), { ...ctx, previousTaskId: 'split' })?.action).toBe('chat');
});

test('the payload marks a correction and names the event it fixes', () => {
  const build = (correction?: boolean) => buildCapturePayload({
    capture: { note: 'moi nguoi 20k', ...(correction ? { correction } : null) }, routingMode: 'cloud_ai', profile: 'auto',
    eventId: 'e2', triggerSource: 'quick_chip', hapticFeedback: false, destination: 'Make', correctionOf: 'e1',
  });
  expect(build(true).data).toMatchObject({ correction: true, correctionOf: 'e1' });
  expect(build(true)).not.toHaveProperty('correction');
  expect(build().data).not.toHaveProperty('correction');
  expect(build().data).not.toHaveProperty('correctionOf');
});
