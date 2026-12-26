import {
  base64ByteLength,
  fileGeminiParts,
  MAX_FILE_BYTES,
  serializeFileAttachments,
  validateCapturedFile,
} from '@/services/device/media/fileAttachments';
import type { CapturedFile } from '@/services/device/media/fileAttachments';

const pdf: CapturedFile = {
  id: 'file-test',
  name: 'test.pdf',
  mimeType: 'application/pdf',
  byteLength: 9,
  base64: 'JVBERi0xLjQK',
  uri: 'file:///private/test.pdf',
  ownedCachePath: '/private/test.pdf',
};

test.each([
  ['YQ==', 1],
  ['YWI=', 2],
  ['YWJj', 3],
  ['JVBERi0xLjQK', 9],
])('measures base64 %s as %i bytes', (value, expected) => {
  expect(base64ByteLength(value)).toBe(expected);
});
test.each(['', 'YQ=', 'data:audio/mp4;base64,YQ==', '=YQ=', 'abc$'])(
  'rejects malformed binary input %s',
  value => {
    expect(() => base64ByteLength(value)).toThrow('invalidFile');
  },
);
test('serializes actual PDF bytes without device paths or cache ownership metadata', () => {
  const sent = serializeFileAttachments([pdf]);
  expect(sent[0]).toMatchObject({
    name: 'test.pdf',
    byteLength: 9,
    base64: 'JVBERi0xLjQK',
  });
  expect(JSON.stringify(sent)).not.toContain('/private/');
  expect(fileGeminiParts([pdf])).toEqual([
    { inlineData: { mimeType: 'application/pdf', data: 'JVBERi0xLjQK' } },
  ]);
});
test('bounds files before sending and rejects mismatched sizes, PDF headers and duplicate identities', () => {
  expect(() =>
    validateCapturedFile({ ...pdf, byteLength: MAX_FILE_BYTES + 1 }),
  ).toThrow('fileTooLarge');
  expect(() => validateCapturedFile({ ...pdf, byteLength: 10 })).toThrow(
    'invalidFile',
  );
  expect(() =>
    validateCapturedFile({ ...pdf, base64: 'YWJj', byteLength: 3 }),
  ).toThrow('invalidFile');
  expect(() => serializeFileAttachments([pdf, pdf])).toThrow('invalidFiles');
});
test('keeps plain text as text for Gemini while sanitizing untrusted file names', () => {
  const text: CapturedFile = {
    ...pdf,
    name: '../notes\n.txt',
    mimeType: 'text/plain',
    base64: 'YWJj',
    byteLength: 3,
    textContent: 'abc',
  };
  expect(serializeFileAttachments([text])[0].name).toBe('.._notes_.txt');
  expect(fileGeminiParts([text])).toEqual([
    { text: 'Attached file: .._notes_.txt\nabc' },
  ]);
  expect(() =>
    validateCapturedFile({ ...text, textContent: undefined }),
  ).toThrow('invalidFile');
});
