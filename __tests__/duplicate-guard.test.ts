import { contentFingerprint } from '@/services/evesense/duplicateGuard';

describe('contentFingerprint', () => {
  test('is a stable SHA-256 hex string', () => {
    const fp = contentFingerprint('task', { transcript: 'Đổ xăng 200k' });
    expect(fp).toMatch(/^[0-9a-f]{64}$/);
    expect(contentFingerprint('task', { transcript: 'Đổ xăng 200k' })).toBe(fp);
  });

  test('ignores case and extra spaces but not Vietnamese accents', () => {
    const fp = contentFingerprint('task', { transcript: 'Đổ xăng 200k' });
    expect(contentFingerprint('task', { transcript: '  đổ   XĂNG 200k ' })).toBe(fp);
    expect(contentFingerprint('task', { transcript: 'Đổ xang 200k' })).not.toBe(fp);
  });

  test('differs by task, amount and photo', () => {
    const fp = contentFingerprint('task', { transcript: 'Đổ xăng 200k', imageBase64: 'AAAA' });
    expect(contentFingerprint('other', { transcript: 'Đổ xăng 200k', imageBase64: 'AAAA' })).not.toBe(fp);
    expect(contentFingerprint('task', { transcript: 'Đổ xăng 300k', imageBase64: 'AAAA' })).not.toBe(fp);
    expect(contentFingerprint('task', { transcript: 'Đổ xăng 200k', imageBase64: 'BBBB' })).not.toBe(fp);
  });

  test('includes confirmed draft fields', () => {
    const base = { transcript: 'Hóa đơn', data: { fields: { amount: '200000' } } };
    expect(contentFingerprint('task', base)).not.toBe(
      contentFingerprint('task', { ...base, data: { fields: { amount: '250000' } } }),
    );
  });

  test('has nothing to compare for an empty capture', () => {
    expect(contentFingerprint('task', { transcript: '   ' })).toBeUndefined();
    expect(contentFingerprint('task', { data: { fields: {} } })).toBeUndefined();
  });
});
