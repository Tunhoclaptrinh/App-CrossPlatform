export type ImageMimeType = 'image/jpeg' | 'image/png';

export interface ImageAttachment {
  uri: string;
  base64: string;
  mimeType: ImageMimeType;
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
