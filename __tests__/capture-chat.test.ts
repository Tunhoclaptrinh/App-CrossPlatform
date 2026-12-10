import { captureDrafts } from '@/services/evesense/captureDrafts';
import {
  formatVnd,
  frequentAmounts,
  maskSensitive,
  matchSlashCommands,
  parseAmountDigits,
  plannedSend,
  splitAmount,
} from '@/services/evesense/captureText';
import { sendTimes } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/SendPanel';

test('masks card and account numbers but leaves money and short numbers alone', () => {
  expect(maskSensitive('Thẻ 4111 1111 1111 1111 hết hạn')).toBe('Thẻ ••••111 hết hạn');
  expect(maskSensitive('STK 0123456789')).toBe('STK ••••789');
  expect(maskSensitive('Trả 1.500.000 đ, phòng 402, ngày 10/12')).toBe('Trả 1.500.000 đ, phòng 402, ngày 10/12');
});

test('offers slash commands only while the box holds a command', () => {
  expect(matchSlashCommands('/c').map(item => item.command)).toEqual(['/chi', '/cat']);
  expect(matchSlashCommands('/lich')).toHaveLength(1);
  expect(matchSlashCommands('mua /chi')).toHaveLength(0);
  expect(matchSlashCommands('/chi tiền')).toHaveLength(0);
});

test('formats money, reads digits and splits a bill upwards', () => {
  expect(formatVnd(1250000)).toBe('1.250.000 đ');
  expect(parseAmountDigits('45.000 đ')).toBe(45000);
  expect(parseAmountDigits('chưa rõ')).toBeUndefined();
  expect(splitAmount(100000, 3)).toBe(34000);
});

test('send times are always in the future', () => {
  const late = new Date(2026, 11, 10, 21, 30);
  const times = sendTimes(late);
  expect(times.tonight.getDate()).toBe(11);
  expect(times.morning.getHours()).toBe(8);
  expect(times.inOneHour.getTime() - late.getTime()).toBe(3600000);
});

test('drafts keep their image, sent entries do not, and pins survive updates', async () => {
  const image = { base64: 'aGk=', mimeType: 'image/png' as const };
  await captureDrafts.save({ id: 'a', status: 'draft', intent: 'auto', note: 'một', fields: {}, image });
  await captureDrafts.togglePin('a');
  await captureDrafts.save({ id: 'a', status: 'draft', intent: 'auto', note: 'hai', fields: {}, image });
  await captureDrafts.save({ id: 'b', status: 'sent', intent: 'auto', note: 'ba', fields: {}, image });
  const entries = await captureDrafts.list();
  expect(entries.find(entry => entry.id === 'a')).toMatchObject({ note: 'hai', pinned: true, image });
  expect(entries.find(entry => entry.id === 'b')?.image).toBeUndefined();
  await captureDrafts.remove('a');
  expect((await captureDrafts.list()).map(entry => entry.id)).toEqual(['b']);
});

test('a timed or Wi-Fi send that was never attempted is waiting, not failed', () => {
  const base = { status: 'pending', nextAttemptAt: '2026-12-11T01:00:00.000Z' };
  expect(plannedSend({ ...base, payload: { data: { scheduledAt: base.nextAttemptAt } } })).toBe('scheduled');
  expect(plannedSend({ ...base, payload: { data: { wifiOnly: true } } })).toBe('wifi');
  expect(plannedSend({ ...base, payload: { data: {} } })).toBeNull();
  expect(plannedSend({ ...base, autoAttempts: 1, payload: { data: { wifiOnly: true } } })).toBeNull();
  expect(plannedSend({ ...base, status: 'failed', payload: { data: { wifiOnly: true } } })).toBeNull();
});

test('offers the most used amounts, leaving out the current one', () => {
  const entries = ['35000', '45000', '35000', '20000', undefined].map(amount => ({ fields: { amount } }));
  expect(frequentAmounts(entries)).toEqual(['35000', '45000', '20000']);
  expect(frequentAmounts(entries, '35000', 1)).toEqual(['45000']);
});
