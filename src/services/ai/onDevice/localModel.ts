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
/** The load in progress, shared so two replies never load the same file twice. */
let loading: { path: string; promise: Promise<LlamaContext> } | undefined;
/** Bumped on every release; a load from an older generation is freed when it lands. */
let generation = 0;

function ensureContext(path: string): Promise<LlamaContext> {
  if (context && contextPath === path) return Promise.resolve(context);
  if (loading?.path === path) return loading.promise;
  const previous = releaseLocalModel();
  const ticket = generation;
  const promise = previous
    .then(() => {
      const { initLlama } = require('llama.rn') as typeof import('llama.rn');
      return initLlama({ model: path, n_ctx: 1024, n_threads: 4, use_mlock: false });
    })
    .then(async loaded => {
      if (ticket !== generation) {
        // Released (or replaced) while loading: free it instead of keeping it.
        await loaded.release().catch(() => undefined);
        throw new Error('model released while loading');
      }
      context = loaded;
      contextPath = path;
      return loaded;
    });
  const entry = { path, promise };
  loading = entry;
  promise
    .catch(() => undefined)
    .then(() => {
      if (loading === entry) loading = undefined;
    });
  return promise;
}

/** Frees model memory (e.g. after removing the model); a load still running is freed when it lands. */
export async function releaseLocalModel() {
  generation += 1;
  loading = undefined;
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
  // One limit for loading the model and writing the reply: a load that hangs
  // must not keep the caller (and its Send button) waiting.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<undefined>(resolve => {
    timer = setTimeout(() => resolve(undefined), timeoutMs);
  });
  try {
    // A load that lands after the limit stays cached for the next reply.
    const llama = await Promise.race([ensureContext(installed.path), deadline]);
    if (!llama) return undefined;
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
    const timeout = deadline.then(() => {
      llama.stopCompletion().catch(() => undefined);
      return undefined;
    });
    const result = await Promise.race([completion, timeout]);
    const reply = result ? firstSentence(result.text) : undefined;
    return reply && isGroundedReply(reply, text, language)
      ? { text: reply, language: language === 'vi' ? 'vi-VN' : 'en-US' }
      : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

export interface LocalCompletionMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LocalCompletion {
  text?: string;
  timedOut?: boolean;
  cancelled?: boolean;
}

/**
 * One completion with one limit for loading and writing, and a cancel. Never
 * throws; on timeout or cancel the generation is stopped and no text returned.
 */
export async function completeWithLocalModel(
  path: string,
  messages: LocalCompletionMessage[],
  {
    timeoutMs,
    signal,
    nPredict = 160,
    responseFormat,
  }: { timeoutMs: number; signal?: AbortSignal; nPredict?: number; responseFormat?: object },
): Promise<LocalCompletion> {
  if (signal?.aborted) return { cancelled: true };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;
  const stop = new Promise<'timeout' | 'cancel'>(resolve => {
    timer = setTimeout(() => resolve('timeout'), timeoutMs);
    onAbort = () => resolve('cancel');
    signal?.addEventListener('abort', onAbort);
  });
  const ended = (reason: 'timeout' | 'cancel'): LocalCompletion =>
    reason === 'timeout' ? { timedOut: true } : { cancelled: true };
  try {
    const loaded = await Promise.race([ensureContext(path), stop]);
    if (typeof loaded === 'string') return ended(loaded);
    const completion = loaded.completion({
      messages,
      enable_thinking: false,
      n_predict: nPredict,
      temperature: 0,
      ...(responseFormat ? { response_format: responseFormat } : null),
    } as Parameters<LlamaContext['completion']>[0]);
    completion.catch(() => undefined);
    const result = await Promise.race([completion, stop]);
    if (typeof result === 'string') {
      loaded.stopCompletion().catch(() => undefined);
      return ended(result);
    }
    return { text: result.text };
  } catch {
    return {};
  } finally {
    clearTimeout(timer);
    if (onAbort) signal?.removeEventListener('abort', onAbort);
  }
}
