export const GIB = 1024 ** 3;

export interface DeviceAiSnapshot {
  platform: 'android' | 'ios' | 'other';
  deviceName: string;
  totalMemoryBytes?: number;
  availableMemoryBytes?: number;
  freeDiskBytes?: number;
  measuredAt: number;
}

export interface LocalModelProfile {
  id: string;
  name: string;
  languages: readonly string[];
  minimumTotalMemoryBytes: number;
  minimumAvailableMemoryBytes: number;
  minimumFreeDiskBytes: number;
  sourceUrl: string;
}

/** Initial app safety budgets, not vendor benchmarks or guaranteed compatibility.
 * No download URL: artifacts need pinned revision/size/SHA and a tested runtime.
 */
export const LOCAL_MODEL_PROFILES: readonly LocalModelProfile[] = [
  {
    id: 'smollm2-135m',
    name: 'SmolLM2 135M · text',
    languages: ['en'],
    minimumTotalMemoryBytes: 2 * GIB,
    minimumAvailableMemoryBytes: 0.75 * GIB,
    minimumFreeDiskBytes: 0.5 * GIB,
    sourceUrl: 'https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct',
  },
  {
    id: 'qwen3-0.6b',
    name: 'Qwen3 0.6B · text',
    languages: ['vi', 'en'],
    minimumTotalMemoryBytes: 3 * GIB,
    minimumAvailableMemoryBytes: 1.25 * GIB,
    minimumFreeDiskBytes: 2 * GIB,
    sourceUrl: 'https://huggingface.co/Qwen/Qwen3-0.6B-GGUF',
  },
];

export type CompatibilityReason =
  | 'unsupportedPlatform'
  | 'unknownLanguage'
  | 'staleMeasurement'
  | 'memoryUnknown'
  | 'memoryLow'
  | 'availableMemoryLow'
  | 'diskUnknown'
  | 'diskLow';

export interface LocalAiAssessment {
  selectedEngine: 'builtin_rules';
  suggestedModel?: LocalModelProfile;
  reasons: CompatibilityReason[];
  hardwareEligible: boolean;
  canInstall: false;
  runtimeStatus: 'not_integrated' | 'ready' | 'unavailable' | 'unsupported';
}

const validBytes = (value: number | undefined): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** Auto-recommendation never installs, enables Cloud or changes routing preferences. */
export function assessLocalAi(
  snapshot: DeviceAiSnapshot,
  language: string,
  now = Date.now(),
  runtimeStatus: LocalAiAssessment['runtimeStatus'] = 'not_integrated',
): LocalAiAssessment {
  const languageCode = language.toLowerCase().split(/[-_]/)[0];
  const suggestedModel = LOCAL_MODEL_PROFILES.find(model =>
    model.languages.includes(languageCode),
  );
  const reasons: CompatibilityReason[] = [];
  if (!['android', 'ios'].includes(snapshot.platform))
    reasons.push('unsupportedPlatform');
  if (!suggestedModel) reasons.push('unknownLanguage');
  if (
    !Number.isFinite(snapshot.measuredAt) ||
    snapshot.measuredAt > now ||
    now - snapshot.measuredAt > 60_000
  )
    reasons.push('staleMeasurement');
  const memoryKnown =
    validBytes(snapshot.totalMemoryBytes) &&
    validBytes(snapshot.availableMemoryBytes) &&
    snapshot.availableMemoryBytes <= snapshot.totalMemoryBytes;
  if (!memoryKnown) reasons.push('memoryUnknown');
  else if (suggestedModel) {
    if (snapshot.totalMemoryBytes! < suggestedModel.minimumTotalMemoryBytes)
      reasons.push('memoryLow');
    if (
      snapshot.availableMemoryBytes! <
      suggestedModel.minimumAvailableMemoryBytes
    )
      reasons.push('availableMemoryLow');
  }
  if (!validBytes(snapshot.freeDiskBytes)) reasons.push('diskUnknown');
  else if (
    suggestedModel &&
    snapshot.freeDiskBytes < suggestedModel.minimumFreeDiskBytes
  )
    reasons.push('diskLow');
  return {
    selectedEngine: 'builtin_rules',
    suggestedModel,
    reasons,
    hardwareEligible: reasons.length === 0,
    // Hardware fit alone must never expose a non-functional installer.
    canInstall: false,
    runtimeStatus,
  };
}

/** Read Linux's available-memory metric; MemFree alone excludes reclaimable cache. */
export function parseMemoryInfo(text: string) {
  if (text.length > 64 * 1024) return {};
  const value = (key: string) => {
    const lines = text.split('\n').filter(line => line.startsWith(`${key}:`));
    if (lines.length !== 1) return undefined;
    const match = lines[0].match(/^[A-Za-z]+:\s+(\d+)\s+kB\s*$/);
    const bytes = match ? Number(match[1]) * 1024 : undefined;
    return validBytes(bytes) ? bytes : undefined;
  };
  const totalMemoryBytes = value('MemTotal');
  const availableMemoryBytes = value('MemAvailable');
  if (
    !validBytes(totalMemoryBytes) ||
    !validBytes(availableMemoryBytes) ||
    availableMemoryBytes > totalMemoryBytes
  )
    return {};
  return { totalMemoryBytes, availableMemoryBytes };
}

/**
 * Whether one specific model fits this device right now (fresh measurement,
 * enough RAM, available RAM and disk). Used to gate a user-requested install;
 * unlike `assessLocalAi` it does not pick a model from the UI language.
 */
export function modelFitsDevice(
  snapshot: DeviceAiSnapshot,
  profileId: string,
  now = Date.now(),
): boolean {
  const profile = LOCAL_MODEL_PROFILES.find(item => item.id === profileId);
  if (!profile || !['android', 'ios'].includes(snapshot.platform)) return false;
  if (!Number.isFinite(snapshot.measuredAt) || now - snapshot.measuredAt > 60_000) return false;
  return (
    validBytes(snapshot.totalMemoryBytes) &&
    validBytes(snapshot.availableMemoryBytes) &&
    validBytes(snapshot.freeDiskBytes) &&
    snapshot.totalMemoryBytes >= profile.minimumTotalMemoryBytes &&
    snapshot.availableMemoryBytes >= profile.minimumAvailableMemoryBytes &&
    snapshot.freeDiskBytes >= profile.minimumFreeDiskBytes
  );
}
