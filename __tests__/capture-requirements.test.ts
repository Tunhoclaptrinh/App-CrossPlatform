import { PRACTICAL_TEMPLATE_IDS, PRACTICAL_TEMPLATE_INFO } from '@/constants/practicalTemplates';
import { missingCaptureInput } from '@/screens/EveSenseHome/captureRequirements';

const full = { note: 'x', imageBase64: 'aW1n', files: [{ id: '1' }] } as never;

test('every practical template asks for its own inputs and accepts a complete capture', () => {
  for (const id of PRACTICAL_TEMPLATE_IDS) {
    expect(missingCaptureInput(id, { note: '' })).toBeTruthy();
    expect(missingCaptureInput(id, full)).toBeUndefined();
  }
  expect(PRACTICAL_TEMPLATE_INFO.stock_count.inputs).toHaveLength(2);
  expect(missingCaptureInput('stock_count', { note: 'x' })).toBe('field');
  expect(missingCaptureInput('utility_bill', { note: 'x' })).toBe('photo');
});

test('split bill accepts a typed note or a receipt photo, but not nothing', () => {
  expect(missingCaptureInput('split_bill', { note: 'Lẩu 600k chia 3, tôi trả' })).toBeUndefined();
  expect(missingCaptureInput('split_bill', { note: '', imageBase64: 'aW1n' })).toBeUndefined();
  expect(missingCaptureInput('split_bill', { note: '  ' })).toBe('photo');
});
