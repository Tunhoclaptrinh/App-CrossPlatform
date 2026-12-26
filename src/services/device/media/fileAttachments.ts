/** Files are private draft data; device paths never belong in a webhook payload. */
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_FILE_COUNT = 3;
export const FILE_MIME_TYPES = [
  'application/pdf',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/aac',
  'text/plain',
  'text/csv',
] as const;
export type FileMimeType = (typeof FILE_MIME_TYPES)[number];
export interface AttachmentBytes {
  id: string;
  name: string;
  mimeType: FileMimeType;
  byteLength: number;
  base64: string;
  durationMs?: number;
  textContent?: string;
}

export interface CapturedFile extends AttachmentBytes {
  uri: string;
  ownedCachePath?: string;
}

export function base64ByteLength(value: string): number {
  if (!value || value.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value))
    throw new Error('invalidFile');
  return (
    (value.length / 4) * 3 -
    (value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0)
  );
}

export function validateAttachmentBytes<T extends AttachmentBytes>(file: T): T {
  if (
    !FILE_MIME_TYPES.includes(file.mimeType) ||
    !file.id ||
    !Number.isSafeInteger(file.byteLength) ||
    file.byteLength <= 0
  )
    throw new Error('invalidFile');
  if (file.byteLength > MAX_FILE_BYTES) throw new Error('fileTooLarge');
  if (base64ByteLength(file.base64) !== file.byteLength)
    throw new Error('invalidFile');
  if (file.mimeType === 'application/pdf' && !file.base64.startsWith('JVBERi0'))
    throw new Error('invalidFile');
  if (
    file.durationMs !== undefined &&
    (!Number.isFinite(file.durationMs) || file.durationMs < 0)
  )
    throw new Error('invalidFile');
  if (file.mimeType.startsWith('text/') && typeof file.textContent !== 'string')
    throw new Error('invalidFile');
  const name = file.name
    .split('')
    .map(char =>
      char.charCodeAt(0) < 32 || char === '/' || char === '\\' ? '_' : char,
    )
    .join('')
    .trim()
    .slice(0, 120);
  if (!name) throw new Error('invalidFile');
  return { ...file, name };
}

export function validateCapturedFile(file: CapturedFile): CapturedFile {
  if (!file.uri) throw new Error('invalidFile');
  return validateAttachmentBytes(file);
}

export function serializeFileAttachments(files: AttachmentBytes[]) {
  if (
    files.length > MAX_FILE_COUNT ||
    new Set(files.map(file => file.id)).size !== files.length
  )
    throw new Error('invalidFiles');
  return files.map(file => {
    const parsed = validateAttachmentBytes(file);
    return {
      id: parsed.id,
      name: parsed.name,
      mimeType: parsed.mimeType,
      byteLength: parsed.byteLength,
      base64: parsed.base64,
      durationMs: parsed.durationMs,
      textContent: parsed.textContent,
    };
  });
}

export function fileGeminiParts(files: AttachmentBytes[]) {
  return files.map(file => {
    const parsed = validateAttachmentBytes(file);
    return parsed.mimeType.startsWith('text/')
      ? { text: `Attached file: ${parsed.name}\n${parsed.textContent}` }
      : { inlineData: { mimeType: parsed.mimeType, data: parsed.base64 } };
  });
}
