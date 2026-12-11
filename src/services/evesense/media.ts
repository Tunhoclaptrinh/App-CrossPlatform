export type ImageMimeType = 'image/jpeg' | 'image/png';

export interface ImageAttachment {
  uri: string;
  base64: string;
  mimeType: ImageMimeType;
}

/** Clockwise degrees a JPEG's EXIF orientation asks for; re-encoding drops that tag. */
export function jpegRotation(base64: string): 0 | 90 | 180 | 270 {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const head = base64.slice(0, 87384);
  const bytes: number[] = [];
  for (let at = 0, buffer = 0, bits = 0; at < head.length; at += 1) {
    const value = alphabet.indexOf(head[at]);
    if (value < 0) break;
    buffer = (buffer * 64 + value) % 16777216;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push(Math.floor(buffer / 2 ** bits) % 256);
    }
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return 0;
  // Walk the segments up to the EXIF block.
  for (let at = 2; at + 4 <= bytes.length && bytes[at] === 0xff; ) {
    const length = bytes[at + 2] * 256 + bytes[at + 3];
    if (bytes[at + 1] === 0xe1 && bytes[at + 4] === 0x45 && bytes[at + 5] === 0x78) {
      const tiff = at + 10;
      const little = bytes[tiff] === 0x49;
      const u16 = (i: number) => (little ? bytes[i] + bytes[i + 1] * 256 : bytes[i] * 256 + bytes[i + 1]);
      const u32 = (i: number) => (little ? u16(i) + u16(i + 2) * 65536 : u16(i) * 65536 + u16(i + 2));
      const directory = tiff + u32(tiff + 4);
      for (let entry = 0; entry < u16(directory); entry += 1) {
        const tag = directory + 2 + entry * 12;
        if (u16(tag) !== 0x0112) continue;
        const orientation = u16(tag + 8);
        return orientation === 6 ? 90 : orientation === 3 ? 180 : orientation === 8 ? 270 : 0;
      }
      return 0;
    }
    at += 2 + length;
  }
  return 0;
}

/** Parse bytes/header/size; native UI decoding and the server must validate content. */
export function parseImageDataUri(value: string): ImageAttachment | undefined {
  const match = value
    .trim()
    .match(/^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (
    !match ||
    match[2].length % 4 !== 0 ||
    match[2].length > (5 * 1024 * 1024 * 4) / 3
  )
    return undefined;
  const base64 = match[2];
  const mimeType = match[1] as ImageMimeType;
  // Check the encoded file signature as well as the declared MIME type.
  if (
    mimeType === 'image/jpeg'
      ? !base64.startsWith('/9j/')
      : !base64.startsWith('iVBORw0KGgo')
  )
    return undefined;
  return { uri: `data:${mimeType};base64,${base64}`, base64, mimeType };
}
