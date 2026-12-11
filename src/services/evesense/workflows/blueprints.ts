import { Platform, Share } from 'react-native';
import { copyText } from '@/services/device/captureTools';
import files from './blueprints.snapshot.json';

/** Workflow files carried by the app, keyed by catalog id (`pnpm run workflows:sync`). */
const FILES = files as Record<string, { file: string; text: string }>;

/** The ready-made workflow listed before every other one. */
export const FEATURED_WORKFLOW_ID = 'ai-invoice-drive';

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

export type BlueprintSource = { file: string; text: string };

/** The whole file, ready to paste; the share sheet where there is no clipboard. */
export async function copyWorkflow({ text }: BlueprintSource): Promise<BlueprintResult> {
  const copied = await copyText(text).catch(() => false);
  return copied ? 'done' : share(text);
}

/** A .json in Downloads for "Import Blueprint"; iOS hands the content to the share sheet. */
export async function saveWorkflow({ file, text }: BlueprintSource): Promise<BlueprintResult> {
  if (Platform.OS !== 'android') return share(text);
  try {
    const { Dirs, FileSystem } =
      require('react-native-file-access') as typeof import('react-native-file-access');
    const temp = `${Dirs.CacheDir}/${file}`;
    await FileSystem.writeFile(temp, text);
    try {
      await FileSystem.cpExternal(temp, file, 'downloads');
    } finally {
      await FileSystem.unlink(temp).catch(() => undefined);
    }
    return 'done';
  } catch {
    return 'failed';
  }
}

export async function copyBlueprint(id: string): Promise<BlueprintResult> {
  const blueprint = blueprintFile(id);
  return blueprint ? copyWorkflow(blueprint) : 'failed';
}

export async function saveBlueprint(id: string): Promise<BlueprintResult> {
  const blueprint = blueprintFile(id);
  return blueprint ? saveWorkflow(blueprint) : 'failed';
}
