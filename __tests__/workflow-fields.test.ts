import {
  captureFieldsError, captureFieldValues, fieldError, hasCaptureFieldContent,
  MAX_CAPTURE_FIELDS, maskWorkflowField, mergeCaptureFields, parseWorkflowFields,
} from '@/services/evesense/workflowFields';
import { templateForm } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/workflowForm';
import { missingCaptureInput } from '@/screens/EveSenseHome/captureRequirements';

it('reads typed values, missing fields and choices without inferring form fields from prose', () => {
  const fields = parseWorkflowFields({
    data: { customer: 'An', quantity: 0, paid: false, items: [{ name: 'Sữa', quantity: 2 }] },
    missing: ['due_date'],
    fieldSchema: [{ key: 'due_date', label: 'Hạn trả', type: 'date' }, { key: 'customer', label: 'Khách hàng', options: ['An', 'Bình'] }],
    aiReply: 'Mật khẩu: không tách câu này thành trường',
  });
  expect(fields.find(field => field.key === 'due_date')).toMatchObject({ label: 'Hạn trả', kind: 'date', required: true, value: '' });
  expect(fields.find(field => field.key === 'quantity')).toMatchObject({ kind: 'number', value: '0' });
  expect(fields.find(field => field.key === 'paid')).toMatchObject({ kind: 'boolean', value: 'false' });
  expect(captureFieldValues({ workflow: fields })).toMatchObject({ quantity: 0, paid: false, items: [{ name: 'Sữa', quantity: 2 }] });
  expect(parseWorkflowFields({ aiReply: 'Hạn trả: thứ sáu' })).toEqual([]);
});

it('ignores prototype keys, credentials, oversized and deeply nested values and caps forms', () => {
  const source = JSON.parse('{"__proto__":{"polluted":true},"constructor":"bad","api_key":"hidden","customer":"ok"}');
  const fields = parseWorkflowFields({ fields: { ...source, large: 'x'.repeat(4001), nested: { a: { b: { c: { d: { e: { f: 1 } } } } } } } });
  expect(fields.map(field => field.key)).toEqual(['customer']);
  expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  expect(parseWorkflowFields({ fields: Object.fromEntries(Array.from({ length: 90 }, (_, i) => [`f${i}`, i])) })).toHaveLength(MAX_CAPTURE_FIELDS);
});

it('validates number, calendar date, JSON, enum, required, false and zero values', () => {
  const [number] = parseWorkflowFields({ fieldSchema: [{ key: 'quantity', type: 'number', required: true }] });
  expect(fieldError(number)).toBe('required');
  expect(fieldError({ ...number, value: '0' })).toBeUndefined();
  expect(fieldError({ ...number, value: '-1.5' })).toBeUndefined();
  expect(fieldError({ ...number, value: '1e309' })).toBe('number');
  expect(fieldError({ ...number, kind: 'date', value: '2026-02-30' })).toBe('date');
  expect(fieldError({ ...number, kind: 'date', value: '2028-02-29' })).toBeUndefined();
  expect(fieldError({ ...number, kind: 'json', value: '[broken]' })).toBe('json');
  expect(fieldError({ ...number, kind: 'boolean', value: 'false' })).toBeUndefined();
  expect(fieldError({ ...number, kind: 'text', value: 'other', choices: ['one'] })).toBe('choice');
});

it('keeps user edits while accepting new AI fields and updated unedited amounts', () => {
  const initial = mergeCaptureFields({}, parseWorkflowFields({ fields: { total: 65000, customer: 'An' } }));
  expect(initial.amount).toBe('65000');
  const current = { ...initial, workflow: initial.workflow!.map(field => field.key === 'customer' ? { ...field, value: 'Bình', edited: true } : field) };
  const next = mergeCaptureFields(current, parseWorkflowFields({ fields: { total: 70000, customer: 'AI guessed', order_code: 'A12' } }));
  expect(next.amount).toBe('70000');
  expect(captureFieldValues(next)).toMatchObject({ total: 70000, customer: 'Bình', order_code: 'A12' });
  const edited = { ...next, amount: '72000', workflow: next.workflow!.map(field => field.key === 'total' ? { ...field, value: '72000', edited: true } : field) };
  expect(captureFieldValues(mergeCaptureFields(edited, parseWorkflowFields({ fields: { total: 80000 } })))).toMatchObject({ amount: '72000', total: 72000 });
});

it('seeds each bundled form in both languages without blocking the first AI extraction', () => {
  const fields = templateForm('asset_handover', 'vi');
  expect(fields.map(field => field.key)).toEqual(['asset', 'serial', 'condition', 'from', 'to', 'handover_date']);
  expect(fields.find(field => field.key === 'asset')?.label).toBe('tài sản');
  expect(templateForm('asset_handover', 'en')[0].label).toBe('asset');
  expect(captureFieldsError({ workflow: fields })).toBeUndefined();
  expect(hasCaptureFieldContent({ workflow: fields })).toBe(false);
  expect(templateForm('unknown', 'vi')).toEqual([]);
});

it('counts filled form values as content but preserves required photo/file constraints', () => {
  const fields = { workflow: parseWorkflowFields({ fields: { customer: 'Bình' } }) };
  expect(hasCaptureFieldContent(fields)).toBe(true);
  expect(missingCaptureInput('conversation_journal', { note: '', fields })).toBeUndefined();
  expect(missingCaptureInput('expense_evidence', { note: '', fields })).toBe('photo');
  expect(missingCaptureInput('document_archive', { note: '', fields })).toBe('file');
});

it('masking a structured field keeps valid JSON and preserves numeric quantities', () => {
  const [field] = parseWorkflowFields({ fields: { items: [{ account: '4111 1111 1111 1111', quantity: 2 }] } });
  const masked = maskWorkflowField(field);
  expect(fieldError(masked)).toBeUndefined();
  expect(captureFieldValues({ workflow: [masked] })).toMatchObject({ items: [{ account: '••••111', quantity: 2 }] });
});

it('a correlated completed receipt reflects what the workflow confirmed rather than old draft edits', () => {
  const field = { ...parseWorkflowFields({ fields: { quantity: 3 } })[0], edited: true };
  const incoming = parseWorkflowFields({ fields: { quantity: 4 } });
  expect(captureFieldValues(mergeCaptureFields({ workflow: [field] }, incoming))).toMatchObject({ quantity: 3 });
  expect(captureFieldValues(mergeCaptureFields({ workflow: [field] }, incoming, true))).toMatchObject({ quantity: 4 });
});
