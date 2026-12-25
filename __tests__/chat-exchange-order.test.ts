import { exchangeOf } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/sendState';

test('a past capture reads in the order it happened: note, question, answer, final reply', () => {
  expect(exchangeOf(['an lau 500k', 'toi tra, chia 4'], [{ after: 0, text: 'Ai trả, chia mấy người?' }], 'Đã ghi 500.000đ chia 4 người.')).toEqual([
    { role: 'user', text: 'an lau 500k' },
    { role: 'assistant', text: 'Ai trả, chia mấy người?' },
    { role: 'user', text: 'toi tra, chia 4' },
    { role: 'assistant', text: 'Đã ghi 500.000đ chia 4 người.' },
  ]);
});

test('a question still waiting is shown once, after the note', () => {
  expect(exchangeOf(['an lau 500k'], [], 'Ai trả?')).toEqual([
    { role: 'user', text: 'an lau 500k' },
    { role: 'assistant', text: 'Ai trả?' },
  ]);
  expect(exchangeOf(['an lau 500k'], [{ after: 0, text: 'Ai trả?' }], 'Ai trả?')).toHaveLength(2);
});

test('the flow question and the choice sit right after the first note', () => {
  expect(exchangeOf(['an lau 500k', 'Nam tra'], [{ after: 0, text: 'Ai trả?' }], 'Đã ghi', [{ question: 'Sổ hay chia tiền?', answer: 'Chia tien nhom' }])).toEqual([
    { role: 'user', text: 'an lau 500k' },
    { role: 'assistant', text: 'Sổ hay chia tiền?' },
    { role: 'user', text: 'Chia tien nhom' },
    { role: 'assistant', text: 'Ai trả?' },
    { role: 'user', text: 'Nam tra' },
    { role: 'assistant', text: 'Đã ghi' },
  ]);
});

test('a flow question answered by typing sits between the two notes, with no extra reply', () => {
  expect(exchangeOf(['An lau 600k', 'Chia tien nhom nha'], [{ after: 1, text: 'Ai trả?' }], undefined, [{ question: 'Sổ hay chia tiền?', answer: 'Chia tien nhom nha', after: 0, typed: true }])).toEqual([
    { role: 'user', text: 'An lau 600k' },
    { role: 'assistant', text: 'Sổ hay chia tiền?' },
    { role: 'user', text: 'Chia tien nhom nha' },
    { role: 'assistant', text: 'Ai trả?' },
  ]);
});
