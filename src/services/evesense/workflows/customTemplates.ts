import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateId } from '@/utils/id';
import { MAX_TEMPLATE_CHARS, sanitizeBlueprint, type TemplateProvider } from './sanitizeBlueprint';

const KEY = '@evesense_custom_templates_v1';
const MAX_ENTRIES = 20;

export interface CustomTemplate {
  id: string;
  name: string;
  provider: TemplateProvider;
  /** Already sanitised; the original text is never stored. */
  text: string;
  removed: number;
  createdAt: string;
}

const listeners = new Set<() => void>();
let writing: Promise<unknown> = Promise.resolve();

async function read(): Promise<CustomTemplate[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(item => item && typeof item.id === 'string' && typeof item.text === 'string')
      : [];
  } catch {
    return [];
  }
}

function write(update: (entries: CustomTemplate[]) => CustomTemplate[]) {
  const next = writing.then(async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify(update(await read())));
    listeners.forEach(listener => listener());
  });
  writing = next.catch(() => undefined);
  return next;
}

/** Workflow templates the user imported, newest first. */
export const customTemplates = {
  list: read,
  async add(raw: string, fallbackName: string): Promise<CustomTemplate> {
    const clean = sanitizeBlueprint(raw);
    const entry: CustomTemplate = {
      id: generateId(),
      name: clean.name || fallbackName,
      provider: clean.provider,
      text: clean.text,
      removed: clean.removed,
      createdAt: new Date().toISOString(),
    };
    await write(entries => {
      if (entries.length >= MAX_ENTRIES) throw new Error('templateLimit');
      return [entry, ...entries];
    });
    return entry;
  },
  remove(id: string) {
    return write(entries => entries.filter(entry => entry.id !== id));
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** A .json picked from the phone; undefined when the picker is closed. */
export async function pickTemplateFile(): Promise<string | undefined> {
  const picker: typeof import('@react-native-documents/picker') = require('@react-native-documents/picker');
  const { FileSystem }: typeof import('react-native-file-access') = require('react-native-file-access');
  let owned: string | undefined;
  try {
    const [selected] = await picker.pick({
      // Some file managers report .json as plain text or as an unknown binary.
      type: [picker.types.json, picker.types.plainText, 'application/octet-stream'],
      allowMultiSelection: false,
    });
    if (selected.size !== null && selected.size > MAX_TEMPLATE_CHARS * 4) throw new Error('templateTooLarge');
    const [copy] = await picker.keepLocalCopy({
      destination: 'cachesDirectory',
      files: [{ uri: selected.uri, fileName: `evesense-${generateId()}.json` }],
    });
    if (copy.status !== 'success') throw new Error('invalidTemplate');
    owned = copy.localUri.replace(/^file:\/\//, '');
    return await FileSystem.readFile(owned, 'utf8');
  } catch (error) {
    if (picker.isErrorWithCode(error) && error.code === picker.errorCodes.OPERATION_CANCELED) return undefined;
    throw error;
  } finally {
    // The copy still holds the unsanitised file.
    if (owned) await FileSystem.unlink(owned).catch(() => undefined);
  }
}
