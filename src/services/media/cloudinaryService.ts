import { MediaError, type LocalImage } from './mediaService';

export interface CloudinaryConfig {
  cloudName: string;
  unsignedPreset: string;
}

/** Factory accepts only public cloudName + unsigned preset; never an API secret. */
export function createCloudinaryService(config: CloudinaryConfig) {
  if (
    !/^[a-zA-Z0-9_-]+$/.test(config.cloudName) ||
    !config.unsignedPreset.trim()
  ) {
    throw new Error(
      'Cloudinary cloud name and unsigned upload preset are required',
    );
  }
  return {
    async uploadImage(
      image: LocalImage,
      options: { signal?: AbortSignal; timeoutMs?: number } = {},
    ): Promise<string> {
      if (
        !image.uri ||
        !image.type.startsWith('image/') ||
        !Number.isFinite(image.width) ||
        !Number.isFinite(image.height) ||
        image.width <= 0 ||
        image.height <= 0 ||
        Math.max(image.width, image.height) > 1024
      ) {
        throw new MediaError(
          'invalid-image',
          'Resize the image before uploading',
        );
      }
      const controller = new AbortController();
      const abort = () => controller.abort();
      if (options.signal?.aborted) controller.abort();
      options.signal?.addEventListener('abort', abort);
      const timer = setTimeout(abort, options.timeoutMs ?? 30000);
      const form = new FormData();
      form.append('file', {
        uri: image.uri,
        name: image.name,
        type: image.type,
      });
      form.append('upload_preset', config.unsignedPreset);
      try {
        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
          { method: 'POST', body: form, signal: controller.signal },
        );
        const data = await response.json();
        if (
          !response.ok ||
          typeof data.secure_url !== 'string' ||
          !data.secure_url.startsWith('https://')
        ) {
          throw new MediaError('upload-failed', 'Image upload failed');
        }
        return data.secure_url;
      } finally {
        clearTimeout(timer);
        options.signal?.removeEventListener('abort', abort);
      }
    },
  };
}
