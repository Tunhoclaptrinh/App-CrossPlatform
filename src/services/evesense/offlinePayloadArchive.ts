import type { DispatchTaskPayload } from './dispatcher';
import { generateId } from '@/utils/id';

const PREFIX = 'evesense-offline-';
const validName = (name: string) =>
  /^evesense-offline-[a-f0-9-]+\.json$/.test(name);

/** Large bodies live in private persistent files, avoiding Android's per-row CursorWindow limit. */
export const offlinePayloadArchive = {
  async write(payload: DispatchTaskPayload): Promise<string> {
    const {
      FileSystem,
      Dirs,
    }: typeof import('react-native-file-access') = require('react-native-file-access');
    const name = `${PREFIX}${generateId()}.json`;
    const path = `${Dirs.DocumentDir}/${name}`;
    try {
      await FileSystem.writeFile(path, JSON.stringify(payload), 'utf8');
    } catch (error) {
      if (await FileSystem.exists(path).catch(() => false))
        await FileSystem.unlink(path).catch(() => undefined);
      throw error;
    }
    return name;
  },
  async read(name: string): Promise<DispatchTaskPayload> {
    if (!validName(name)) throw new Error('invalidArchive');
    const {
      FileSystem,
      Dirs,
    }: typeof import('react-native-file-access') = require('react-native-file-access');
    const parsed: unknown = JSON.parse(
      await FileSystem.readFile(`${Dirs.DocumentDir}/${name}`, 'utf8'),
    );
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      throw new Error('invalidArchive');
    return parsed as DispatchTaskPayload;
  },
  async remove(name: string): Promise<void> {
    if (!validName(name)) throw new Error('invalidArchive');
    const {
      FileSystem,
      Dirs,
    }: typeof import('react-native-file-access') = require('react-native-file-access');
    const path = `${Dirs.DocumentDir}/${name}`;
    if (await FileSystem.exists(path)) await FileSystem.unlink(path);
  },
};
