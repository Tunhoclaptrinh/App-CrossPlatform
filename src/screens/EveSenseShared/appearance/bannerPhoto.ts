import { generateId } from '@/utils/id';

const NAME = /\/evesense-banner-[a-fA-F0-9-]+\.jpg$/;

/** Deletes a banner photo this app copied itself; any other path is left alone. */
export async function removeBannerPhoto(uri?: string) {
  if (!uri) return;
  const { FileSystem, Dirs }: typeof import('react-native-file-access') = require('react-native-file-access');
  const path = uri.replace(/^file:\/\//, '');
  // ".." or "." segments could point outside the documents folder.
  if (!path.startsWith(`${Dirs.DocumentDir}/`) || !NAME.test(path) || /(^|\/)\.{1,2}(\/|$)/.test(path)) return;
  if (await FileSystem.exists(path)) await FileSystem.unlink(path);
}

/**
 * Lets the user pick a photo and keeps a private copy of it, because the
 * picker's own file sits in a cache the system may empty. Undefined on cancel.
 */
export async function pickBannerPhoto(): Promise<string | undefined> {
  const picker: typeof import('react-native-image-picker') = require('react-native-image-picker');
  const { FileSystem, Dirs }: typeof import('react-native-file-access') = require('react-native-file-access');
  const response = await picker.launchImageLibrary({
    mediaType: 'photo',
    maxWidth: 1400,
    maxHeight: 1400,
    quality: 0.8,
    selectionLimit: 1,
  });
  if (response.didCancel) return;
  const source = response.assets?.[0]?.uri;
  if (response.errorCode || !source) throw new Error('bannerPhotoFailed');
  const target = `${Dirs.DocumentDir}/evesense-banner-${generateId()}.jpg`;
  await FileSystem.cp(source, target);
  return `file://${target}`;
}
