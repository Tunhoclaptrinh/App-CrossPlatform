import { readPhotoText, taskFor } from '@/services/evesense/captureDetection';
import type { QuickTask } from '@/types/evesense';

test('tells a transfer from a receipt and reads amount and code', () => {
  expect(readPhotoText('Giao dịch thành công\nSố tiền 3.000.000 VND\nMã giao dịch: ft26345abc')).toEqual({
    kind: 'transfer', amount: 3000000, code: 'FT26345ABC',
  });
  expect(readPhotoText('HÓA ĐƠN\nCà phê 25.000\nTổng cộng 45.000đ')).toMatchObject({ kind: 'receipt', amount: 45000 });
  expect(readPhotoText('con mèo')).toEqual({ kind: undefined, amount: undefined, code: undefined });
});

test('picks only an installed task made for that kind', () => {
  const tasks = [{ id: '1', templateId: 'expense' }, { id: '2', templateId: 'shared_savings' }] as QuickTask[];
  expect(taskFor('transfer', tasks)?.id).toBe('2');
  expect(taskFor('receipt', tasks)?.id).toBe('1');
  expect(taskFor('transfer', tasks.slice(0, 1))).toBeUndefined();
  expect(taskFor(undefined, tasks)).toBeUndefined();
});
