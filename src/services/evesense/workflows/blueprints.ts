import { Platform, Share } from 'react-native';
import { copyText } from '@/services/device/captureTools';
import files from './blueprints.snapshot.json';

/** Workflow files carried by the app, keyed by catalog id (`pnpm run workflows:sync`). */
const FILES = files as Record<string, { file: string; text: string }>;

export const blueprintFile = (id: string) => FILES[id];

export type BlueprintResult = 'done' | 'shared' | 'failed';

async function share(text: string): Promise<BlueprintResult> {
  try {
    await Share.share({ message: text });
    return 'shared';
  } catch {
    return 'failed';
  }
}

/** The whole file, ready to paste; the share sheet where there is no clipboard. */
export async function copyBlueprint(id: string): Promise<BlueprintResult> {
  const blueprint = blueprintFile(id);
  if (!blueprint) return 'failed';
  const copied = await copyText(blueprint.text).catch(() => false);
  return copied ? 'done' : share(blueprint.text);
}

/** A .json in Downloads for "Import Blueprint"; iOS hands the content to the share sheet. */
export async function saveBlueprint(id: string): Promise<BlueprintResult> {
  const blueprint = blueprintFile(id);
  if (!blueprint) return 'failed';
  if (Platform.OS !== 'android') return share(blueprint.text);
  try {
    const { Dirs, FileSystem } =
      require('react-native-file-access') as typeof import('react-native-file-access');
    const temp = `${Dirs.CacheDir}/${blueprint.file}`;
    await FileSystem.writeFile(temp, blueprint.text);
    try {
      await FileSystem.cpExternal(temp, blueprint.file, 'downloads');
    } finally {
      await FileSystem.unlink(temp).catch(() => undefined);
    }
    return 'done';
  } catch {
    return 'failed';
  }
}
