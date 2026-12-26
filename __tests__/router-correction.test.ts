import { intentDecision, intentUserPayload, readIntent, type RouterTaskSpec } from '@/services/ai/cloudRouter';
import { buildCapturePayload } from '@/screens/EveSenseHome/captureSend';

const tasks: RouterTaskSpec[] = [
  { id: 'split', name: 'Chia tiền nhóm', kind: 'expense', description: '', fields: [{ key: 'amount', label: 'Số tiền', required: true, kind: 'number' }] },
  { id: 'todo', name: 'Việc cần làm', kind: 'todo', description: '', fields: [] },
];
const base = { tasks, text: 'khong phai, moi nguoi 20k', appLanguage: 'vi' as const };
const previous = { taskId: 'split', text: 'het 20k nhom 5 nguoi', result: 'Đã ghi' };
const correctionAnswer = { intent: 'action', action: 'correction', language: 'vi' };

test('the intent step sees the previous capture by task name, only for a task that exists', () => {
  expect(intentUserPayload({ ...base, previous }).previous_capture).toEqual({ task_name: 'Chia tiền nhóm', text: 'het 20k nhom 5 nguoi', result: 'Đã ghi' });
  expect(intentUserPayload({ ...base, previous: { taskId: 'gone', text: 'x' } }).previous_capture).toBeNull();
  expect(intentUserPayload(base).previous_capture).toBeNull();
});

test('a correction goes to the previous task with no fields; without a previous capture it is a new note', () => {
  const input = { ...base, previous, selectedTaskId: 'todo' };
  expect(intentDecision(readIntent(correctionAnswer, input)!, input)).toMatchObject({
    action: 'route', taskId: 'split', confidence: 1, fields: [], correctsPrevious: true, intent: 'action', actionType: 'correction',
  });
  const plain = readIntent(correctionAnswer, base)!;
  expect(plain.action).toBe('new_capture');
  // A new capture is left to the route step.
  expect(intentDecision(plain, base)).toBeUndefined();
  // While the workflow waits for an answer, nothing is a correction.
  expect(readIntent(correctionAnswer, { ...base, previous, pending: { question: 'Ai trả?', note: 'lau 600k' } })?.action).toBe('new_capture');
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
