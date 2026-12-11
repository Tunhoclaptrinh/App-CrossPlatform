import AsyncStorage from '@react-native-async-storage/async-storage';
import type { InferredIntent } from '@/types/evesense';

const KEY = '@evesense_capture_drafts_v1';
const MAX_ENTRIES = 40;
/** Larger photos are not kept: Android limits one stored row to about 2 MB. */
const MAX_IMAGE_CHARS = 1_200_000;

export interface CaptureFields {
  amount?: string;
  category?: string;
  vendor?: string;
  location?: string;
  /** Fields the user named. */
  custom?: { label: string; value: string }[];
  /** Declarative fields from the selected template or a reviewed workflow reply. */
  workflow?: import('./workflowFields').WorkflowField[];
}

export interface SavedCapture {
  id: string;
  status: 'draft' | 'sent';
  /** How a finished capture left: kept on the phone or still waiting. Absent means sent. */
  delivery?: 'local' | 'queued';
  intent: InferredIntent;
  note: string;
  fields: CaptureFields;
  image?: { base64: string; mimeType: 'image/jpeg' | 'image/png' };
  pinned: boolean;
  updatedAt: string;
}

const listeners = new Set<() => void>();
let writing: Promise<unknown> = Promise.resolve();

async function read(): Promise<SavedCapture[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(update: (entries: SavedCapture[]) => SavedCapture[]) {
  const next = writing.then(async () => {
    const entries = update(await read());
    // Pinned entries are never dropped; images are kept only for open drafts.
    const kept = [...entries.filter(entry => entry.pinned), ...entries.filter(entry => !entry.pinned)]
      .slice(0, MAX_ENTRIES)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    await AsyncStorage.setItem(KEY, JSON.stringify(kept));
    listeners.forEach(listener => listener());
  });
  writing = next.catch(() => undefined);
  return next;
}

/** Local drafts and the text of recent captures. Not backed up, never sent by itself. */
export const captureDrafts = {
  list: read,
  save(entry: Omit<SavedCapture, 'updatedAt' | 'pinned'> & { pinned?: boolean }) {
    return write(entries => {
      const previous = entries.find(item => item.id === entry.id);
      const image = entry.status === 'draft' && entry.image && entry.image.base64.length <= MAX_IMAGE_CHARS ? entry.image : undefined;
      return [
        { ...entry, image, pinned: entry.pinned ?? previous?.pinned ?? false, updatedAt: new Date().toISOString() },
        ...entries.filter(item => item.id !== entry.id),
      ];
    });
  },
  remove(id: string) {
    return write(entries => entries.filter(entry => entry.id !== id));
  },
  togglePin(id: string) {
    return write(entries => entries.map(entry => (entry.id === id ? { ...entry, pinned: !entry.pinned } : entry)));
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
