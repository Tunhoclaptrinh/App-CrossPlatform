import { z } from 'zod';
import type {
  EvidenceArchiveEntry,
  EvidenceArchiveSettings,
} from '@/types/evesense';
import { parseStoredEvidenceArchiveEntries } from '@/utils/evesense';
import { generateId } from '@/utils/id';
import { parseImageDataUri } from './media';
import { serializeFileAttachments, FILE_MIME_TYPES } from './fileAttachments';
import type { AttachmentBytes } from './fileAttachments';
import { utf8ByteLength } from './payloadLimits';

export const ARCHIVE_QUOTA = 256 * 1024 * 1024;
export const archiveMessageSchema = z.object({
  id: z.string().min(1).max(120),
  role: z.enum(['user', 'assistant']),
  text: z.string().max(20000),
  timestamp: z.string().datetime(),
});
export type ArchiveMessage = z.infer<typeof archiveMessageSchema>;
export function serializeArchiveConversation(value: unknown): ArchiveMessage[] {
  const messages = z.array(archiveMessageSchema).max(200).parse(value);
  if (
    new Set(messages.map(message => message.id)).size !== messages.length ||
    utf8ByteLength(JSON.stringify(messages)) > 256 * 1024
  )
    throw new Error('archiveTooLarge');
  return messages;
}
const fileSchema = z.object({
  sourceId: z.string().min(1).max(120),
  displayName: z.string().min(1).max(120),
  mimeType: z.enum([...FILE_MIME_TYPES, 'image/jpeg', 'image/png']),
  bytes: z
    .number()
    .int()
    .positive()
    .max(5 * 1024 * 1024),
  localName: z
    .string()
    .regex(/^media-\d+\.(jpg|png|pdf|m4a|mp3|wav|aac|txt|csv)$/)
    .optional(),
  sha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
});
const manifestSchema = z.object({
  version: z.literal(1),
  eventId: z.string().min(1).max(120),
  title: z.string().min(1).max(120),
  timestamp: z.string().datetime(),
  destination: z.enum(['local', 'drive', 'both']),
  policyId: z.string().max(80),
  messages: z.array(archiveMessageSchema).max(200),
  files: z.array(fileSchema).max(4),
  keepsConversation: z.boolean(),
});
const receiptSchema = z.object({
  timestamp: z.string().datetime(),
  processingState: z.string().max(40),
  httpStatus: z.number().int().min(100).max(599).optional(),
  reply: archiveMessageSchema.optional(),
  cloudFileIds: z.array(z.string().regex(/^[A-Za-z0-9_-]{3,200}$/)).max(50),
});
export type ArchiveReceipt = z.infer<typeof receiptSchema>;
export type ArchiveManifest = z.infer<typeof manifestSchema>;
export interface ArchiveInput {
  eventId: string;
  title: string;
  settings: EvidenceArchiveSettings;
  note?: string;
  conversation?: ArchiveMessage[];
  imageBase64?: string;
  imageMimeType?: 'image/jpeg' | 'image/png';
  files?: AttachmentBytes[];
}
export interface ArchiveFilePort {
  mkdir(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  write(
    path: string,
    value: string,
    encoding: 'base64' | 'utf8',
  ): Promise<void>;
  read(path: string): Promise<string>;
  move(from: string, to: string): Promise<void>;
  remove(path: string): Promise<void>;
  size(path: string): Promise<number>;
  hash(path: string): Promise<string>;
  usedBytes(): Promise<number>;
  freeBytes(): Promise<number>;
  uri(path: string): string;
}
export interface ArchiveIndexPort {
  read(): EvidenceArchiveEntry[];
  replace(entries: EvidenceArchiveEntry[]): Promise<void>;
}
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/pdf': 'pdf',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/aac': 'aac',
  'text/plain': 'txt',
  'text/csv': 'csv',
};

/** Files are immutable revisions; the persisted index is the commit pointer. */
export function createEvidenceArchive(
  fs: ArchiveFilePort,
  index: ArchiveIndexPort,
) {
  let tail: Promise<unknown> = Promise.resolve();
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const next = tail.then(work);
    tail = next.catch(() => undefined);
    return next;
  };
  const entries = () => parseStoredEvidenceArchiveEntries(index.read());
  const entryFor = (id: string) => {
    const entry = entries().find(item => item.id === id);
    if (!entry) throw new Error('archiveNotFound');
    return entry;
  };
  const capacity = async (bytes: number) => {
    if (
      (await fs.usedBytes()) + bytes > ARCHIVE_QUOTA ||
      (await fs.freeBytes()) < bytes + 65536
    )
      throw new Error('archiveFull');
  };
  const clean = async (path: string) => {
    // Best effort after a committed pointer. Never delete outside this owned namespace.
    if (await fs.exists(path).catch(() => false))
      await fs.remove(path).catch(() => undefined);
  };
  return {
    save(input: ArchiveInput): Promise<EvidenceArchiveEntry> {
      return serial(async () => {
        const old = entries().find(item => item.eventId === input.eventId);
        if (old?.attempted) throw new Error('archiveAlreadyAttempted');
        if (!old && entries().length >= 200) throw new Error('archiveFull');
        const timestamp = new Date().toISOString();
        const local = input.settings.destination !== 'drive';
        const incomingMessages = input.settings.includeConversation
          ? input.conversation ??
            (input.note?.trim()
              ? [
                  {
                    id: 'note',
                    role: 'user' as const,
                    text: input.note,
                    timestamp,
                  },
                ]
              : [])
          : [];
        const validatedMessages =
          serializeArchiveConversation(incomingMessages);
        const messages = local ? validatedMessages : [];
        const manifest: ArchiveManifest = manifestSchema.parse({
          version: 1,
          eventId: input.eventId,
          title: input.title,
          timestamp,
          destination: input.settings.destination,
          policyId: input.settings.policyId,
          keepsConversation: local && input.settings.includeConversation,
          messages,
          files: [],
        });
        const binaries: {
          sourceId: string;
          name: string;
          mimeType: ArchiveManifest['files'][number]['mimeType'];
          base64: string;
          bytes: number;
        }[] = [];
        if (input.imageBase64 && input.settings.includeImages) {
          const image = parseImageDataUri(
            `data:${input.imageMimeType ?? 'image/jpeg'};base64,${
              input.imageBase64
            }`,
          );
          if (!image) throw new Error('invalidArchiveImage');
          binaries.push({
            sourceId: 'photo',
            name: 'photo',
            mimeType: image.mimeType,
            base64: image.base64,
            bytes:
              (image.base64.length / 4) * 3 -
              (image.base64.endsWith('==')
                ? 2
                : image.base64.endsWith('=')
                ? 1
                : 0),
          });
        }
        for (const file of serializeFileAttachments(input.files ?? [])) {
          binaries.push({
            sourceId: file.id,
            name: file.name,
            mimeType: file.mimeType,
            base64: file.base64,
            bytes: file.byteLength,
          });
        }
        await capacity(
          (local ? binaries.reduce((sum, b) => sum + b.bytes, 0) : 0) +
            utf8ByteLength(JSON.stringify(manifest)) +
            16384,
        );
        const id = old?.id ?? `session-${generateId()}`;
        const revisionId = `rev-${generateId()}`;
        const revision = `${id}/${revisionId}`;
        if ((!old && (await fs.exists(id))) || (await fs.exists(revision)))
          throw new Error('archiveCorrupt');
        await fs.mkdir(id);
        try {
          await fs.mkdir(revision);
          let bytes = 0;
          for (const [n, binary] of binaries.entries()) {
            const localName = local
              ? `media-${n}.${extensions[binary.mimeType]}`
              : undefined;
            let sha256: string | undefined;
            if (localName) {
              const path = `${revision}/${localName}`;
              await fs.write(path, binary.base64, 'base64');
              if ((await fs.size(path)) !== binary.bytes)
                throw new Error('archiveCorrupt');
              sha256 = await fs.hash(path);
              bytes += binary.bytes;
            }
            manifest.files.push(
              fileSchema.parse({
                sourceId: binary.sourceId,
                displayName: binary.name,
                mimeType: binary.mimeType,
                bytes: binary.bytes,
                localName,
                sha256,
              }),
            );
          }
          const text = JSON.stringify(manifestSchema.parse(manifest));
          await fs.write(`${revision}/manifest.json`, text, 'utf8');
          bytes += await fs.size(`${revision}/manifest.json`);
          const entry: EvidenceArchiveEntry = {
            id,
            revisionId,
            destination: input.settings.destination,
            title: input.title,
            eventId: input.eventId,
            createdAt: old?.createdAt ?? timestamp,
            updatedAt: timestamp,
            bytes,
            fileCount: manifest.files.length,
            attempted: false,
            status:
              input.settings.destination === 'local'
                ? 'local_saved'
                : 'cloud_pending',
          };
          await index.replace([
            entry,
            ...entries().filter(item => item.id !== id),
          ]);
          if (old) {
            await clean(`${id}/${old.revisionId}`);
            if (old.receiptId) await clean(`${id}/${old.receiptId}.json`);
          }
          return entry;
        } catch (error) {
          await clean(revision);
          if (!old) await clean(id);
          throw error;
        }
      });
    },
    markAttempted(id: string, attempted = true) {
      return serial(async () => {
        const entry = entryFor(id);
        await index.replace(
          entries().map(item =>
            item.id === id ? { ...entry, attempted } : item,
          ),
        );
      });
    },
    finish(id: string, value: ArchiveReceipt, cloudSaved: boolean) {
      return serial(async () => {
        const entry = entryFor(id);
        const manifest = manifestSchema.parse(
          JSON.parse(await fs.read(`${id}/${entry.revisionId}/manifest.json`)),
        );
        if (manifest.eventId !== entry.eventId)
          throw new Error('archiveCorrupt');
        const receipt = receiptSchema.parse({
          ...value,
          reply: manifest.keepsConversation ? value.reply : undefined,
        });
        const receiptId = `receipt-${generateId()}`;
        const path = `${id}/${receiptId}.json`;
        const text = JSON.stringify(receipt);
        await capacity(utf8ByteLength(text));
        try {
          await fs.write(path, text, 'utf8');
          const oldSize = entry.receiptId
            ? await fs.size(`${id}/${entry.receiptId}.json`)
            : 0;
          const next: EvidenceArchiveEntry = {
            ...entry,
            receiptId,
            updatedAt: receipt.timestamp,
            bytes: entry.bytes - oldSize + (await fs.size(path)),
            cloudFileIds: receipt.cloudFileIds,
            status:
              manifest.destination === 'local'
                ? 'local_saved'
                : cloudSaved
                ? 'cloud_saved'
                : 'cloud_pending',
          };
          await index.replace(
            entries().map(item => (item.id === id ? next : item)),
          );
          if (entry.receiptId) await clean(`${id}/${entry.receiptId}.json`);
          return next;
        } catch (error) {
          await clean(path);
          throw error;
        }
      });
    },
    read(id: string) {
      return serial(async () => {
        const entry = entryFor(id);
        const manifest = manifestSchema.parse(
          JSON.parse(await fs.read(`${id}/${entry.revisionId}/manifest.json`)),
        );
        if (manifest.eventId !== entry.eventId)
          throw new Error('archiveCorrupt');
        const receipt = entry.receiptId
          ? receiptSchema.parse(
              JSON.parse(await fs.read(`${id}/${entry.receiptId}.json`)),
            )
          : undefined;
        const files = [];
        for (const file of manifest.files) {
          const path = file.localName
            ? `${id}/${entry.revisionId}/${file.localName}`
            : undefined;
          if (
            path &&
            ((await fs.size(path)) !== file.bytes ||
              (await fs.hash(path)) !== file.sha256)
          )
            throw new Error('archiveCorrupt');
          const preview =
            path && file.mimeType.startsWith('text/')
              ? await fs
                  .read(path)
                  .then(text => text.slice(0, 8000))
                  .catch(() => undefined)
              : undefined;
          files.push({
            ...file,
            uri: path ? fs.uri(path) : undefined,
            preview,
          });
        }
        return {
          entry,
          manifest,
          receipt,
          files,
          messages: [
            ...manifest.messages,
            ...(receipt?.reply ? [receipt.reply] : []),
          ],
        };
      });
    },
    remove(id: string) {
      return serial(async () => {
        const entry = entryFor(id);
        const previous = entries();
        const trash = `trash-${generateId()}`;
        await fs.move(id, trash);
        try {
          await index.replace(entries().filter(item => item.id !== id));
        } catch (error) {
          await fs.move(trash, id);
          throw error;
        }
        try {
          await fs.remove(trash);
        } catch (error) {
          await fs.move(trash, id);
          await index.replace(
            previous.map(item => (item.id === id ? entry : item)),
          );
          throw error;
        }
      });
    },
  };
}
