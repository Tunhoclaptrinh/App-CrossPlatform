import type { LlamaContext } from 'llama.rn';
import i18n from '@/i18n';
import { modelFitsDevice } from './compatibility';
import { readDeviceAiSnapshot } from './deviceProbe';
import { modelFilePort } from './modelFiles';
import { createModelInstaller } from './modelInstaller';
import type { ModelArtifactPort } from './modelInstaller';
import { MODEL_PACKAGES, modelFileName } from './modelPackages';
import type { ModelPackage } from './modelPackages';
import { isGroundedReply, noteLanguage } from './replyGuard';
import { readNativeRuntimeSnapshot } from './runtimeProbe';

/**
 * Installer gated on a fresh device + runtime check every time (download start
 * and again before the file is committed), never on a cached UI flag.
 */
export const localModelInstaller = createModelInstaller(modelFilePort, {
  check: async (model: ModelPackage) => {
    const [snapshot, runtime] = await Promise.all([
      readDeviceAiSnapshot(),
      readNativeRuntimeSnapshot(),
    ]);
    return runtime.status === 'ready' && modelFitsDevice(snapshot, model.profileId);
  },
});

export interface InstalledModel {
  model: ModelPackage;
  path: string;
}

/**
 * Fast check used before each local reply: the file exists with the exact
 * audited size. The full SHA-256 check runs once at install time.
 */
export async function findInstalledModel(
  files: ModelArtifactPort = modelFilePort,
): Promise<InstalledModel | undefined> {
  for (const model of MODEL_PACKAGES) {
    const file = modelFileName(model);
    try {
      if ((await files.exists(file)) && (await files.size(file)) === model.bytes) {
        return { model, path: files.uri(file) };
      }
    } catch {
      /* unreadable entry: treat as not installed */
    }
  }
  return undefined;
}

let context: LlamaContext | undefined;
let contextPath: string | undefined;

async function ensureContext(path: string): Promise<LlamaContext> {
  if (context && contextPath === path) return context;
  await releaseLocalModel();
  const { initLlama } = require('llama.rn') as typeof import('llama.rn');
  context = await initLlama({ model: path, n_ctx: 1024, n_threads: 4, use_mlock: false });
  contextPath = path;
  return context;
}

/** Frees model memory (e.g. after removing the model). */
export async function releaseLocalModel() {
  const current = context;
  context = undefined;
  contextPath = undefined;
  if (current) await current.release().catch(() => undefined);
}

/** Drops chain-of-thought blocks and whitespace some small models emit. */
export function cleanLocalReply(text: string): string | undefined {
  const cleaned = text
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<\|[^|>]*\|>/g, '')
    .trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Short instruction plus one worked example: tiny models (135M–0.6B) follow an
 * example far better than a long rule list, and otherwise echo the prompt. The
 * example reply states no fact, so copying it cannot invent anything.
 */
const PROMPTS = {
  vi: {
    system: 'Bạn là Eve. Trả lời đúng một câu ngắn, thân thiện, xác nhận ghi chú đã được lưu.',
    exampleNote: 'Tưới cây',
    exampleReply: 'Đã lưu ghi chú của bạn.',
    note: (text: string) => `Ghi chú đã lưu: "${text}"`,
  },
  en: {
    system: 'You are Eve. Reply with exactly one short, friendly sentence confirming the note was saved.',
    exampleNote: 'Water the plants',
    exampleReply: 'Got it, I saved your note.',
    note: (text: string) => `Saved note: "${text}"`,
  },
} as const;

/** The model's main language (used for the settings test prompt). */
export function replyLanguage(model: ModelPackage): 'vi' | 'en' {
  return model.languages.includes('vi') ? 'vi' : 'en';
}

/** Keeps the first sentence and drops anything that repeats the instruction. */
export function firstSentence(text: string): string | undefined {
  const cleaned = cleanLocalReply(text);
  if (!cleaned) return undefined;
  const line = cleaned.split('\n').map(item => item.trim()).find(Boolean) ?? '';
  const match = line.match(/^.+?[.!?](?=\s|$)/);
  const sentence = (match ? match[0] : line).trim();
  return sentence.length > 0 ? sentence : undefined;
}

export interface LocalReply {
  text: string;
  /** BCP-47 tag for read-aloud, matching the reply language. */
  language: 'vi-VN' | 'en-US';
}

/**
 * A short on-device reply to a capture, in the note's language or else the app's.
 * Returns undefined (the caller shows the plain "saved" message) when no model is
 * installed or none speaks that language, the note is empty, the reply states
 * anything the note does not, the runtime fails or the time limit passes; never
 * throws, never sends data anywhere.
 */
export async function generateLocalReply(
  note: string,
  timeoutMs = 45_000,
): Promise<LocalReply | undefined> {
  const text = note.trim();
  if (!text) return undefined;
  const installed = await findInstalledModel();
  if (!installed) return undefined;
  const language = noteLanguage(text, i18n.language === 'en' ? 'en' : 'vi');
  if (!installed.model.languages.includes(language)) return undefined;
  const prompt = PROMPTS[language];
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const llama = await ensureContext(installed.path);
    const completion = llama.completion({
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.note(prompt.exampleNote) },
        { role: 'assistant', content: prompt.exampleReply },
        { role: 'user', content: prompt.note(text) },
      ],
      enable_thinking: false,
      n_predict: 64,
      temperature: 0.2,
    });
    const timeout = new Promise<undefined>(resolve => {
      timer = setTimeout(() => {
        llama.stopCompletion().catch(() => undefined);
        resolve(undefined);
      }, timeoutMs);
    });
    const result = await Promise.race([completion, timeout]);
    const reply = result ? firstSentence(result.text) : undefined;
    return reply && isGroundedReply(reply, text, language)
      ? { text: reply, language: language === 'vi' ? 'vi-VN' : 'en-US' }
      : undefined;
  } catch {
    return undefined;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
