import { HOME_SCENES } from '@/types/appearance';
import { z } from 'zod';
import { ROUTING_MODES } from '@/types/evesense';
import { automationConnectionSchema, quickTaskSchema } from '@/utils/evesense';

export const MAX_BACKUP_LENGTH = 256 * 1024;
const color = z.string().max(100).refine(value =>
  /^(#(?:[a-f\d]{3}|[a-f\d]{4}|[a-f\d]{6}|[a-f\d]{8})|rgba?\([\d\s.,%]+\)|transparent|black|white)$/i.test(value));
const radius = z.number().finite().min(0).max(9999).optional();
const connection = automationConnectionSchema.omit({
  lastTestedAt: true, lastTestStatus: true, lastTestMessage: true,
  lastTestCode: true, lastTestHttpStatus: true, revokedAt: true,
  gatewayAccountId: true, gatewaySignedOut: true, accountOwner: true,
}).superRefine((value, context) => {
  if (value.provider !== 'device') {
    try {
      const url = new URL(value.webhookUrl);
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) throw new Error('invalidWebhook');
    } catch { context.addIssue({ code: 'custom', message: 'invalidWebhook' }); }
  }
  if ([value.authHeaderKey, value.authHeaderValue].some(field => field && /[\r\n]/.test(field))) {
    context.addIssue({ code: 'custom', message: 'invalidHeader' });
  }
  if (value.provider === 'gateway' && value.encryptionEnabled && !value.encryptionKey?.trim()) {
    context.addIssue({ code: 'custom', message: 'missingKey' });
  }
});

/** An allowlist: never back up sessions, user tokens, media or assistant messages. */
export const configurationSchema = z.object({
  connections: z.array(connection).max(50),
  quickTasks: z.array(quickTaskSchema).max(200),
  routingMode: z.enum(ROUTING_MODES),
  language: z.enum(['vi', 'en']),
  themeMode: z.enum(['system', 'light', 'dark']),
  themeStyle: z.enum(['default', 'apple-glass', 'liquid']),
  headerFloating: z.boolean().optional(),
  meshVariant: z.enum(['aurora', 'sunset', 'ocean', 'minimal']),
  homeAppearance: z.object({
    scene: z.enum(HOME_SCENES),
    mascot: z.boolean(),
    showProfiles: z.boolean(),
    showTasks: z.boolean(),
    tips: z.boolean(),
    edgeHandle: z.boolean(),
  }).optional(),
  accentColor: z.enum(['cyan', 'blue', 'emerald', 'violet', 'amber', 'rose']),
  radiusPreset: z.enum(['sharp', 'compact', 'standard', 'smooth']),
  globalControlSize: z.enum(['sm', 'md', 'lg']),
  fontScale: z.enum(['small', 'standard', 'large']),
  headerSize: z.enum(['sm', 'md', 'lg']),
  headerVariant: z.enum(['standard', 'floating-pill', 'frosted-capsule']),
  headerBackStyle: z.enum(['text', 'circle', 'glass-capsule']),
  headerActionStyle: z.enum(['individual', 'capsule']),
  headerTitleAlign: z.enum(['left', 'center', 'right']),
  customCardRadius: radius,
  headerBorderRadius: radius,
  headerTitleColor: color.optional(),
  headerSubtitleColor: color.optional(),
  headerTintColor: color.optional(),
  headerBgColor: color.optional(),
  globalContrast: z.enum(['normal', 'high', 'subtle']),
  globalShadow: z.union([z.boolean(), z.enum(['none', 'sm', 'md', 'lg'])]),
  globalControlVariant: z.enum(['standard', 'filled', 'glass', 'elevated', 'outline']),
  reduceMotion: z.boolean(),
  hapticsEnabled: z.boolean(),
}).superRefine((value, context) => {
  const ids = new Set(value.connections.map(item => item.id));
  if (ids.size !== value.connections.length || new Set(value.quickTasks.map(item => item.id)).size !== value.quickTasks.length) {
    context.addIssue({ code: 'custom', message: 'duplicateIds' });
  }
  if (value.quickTasks.some(task => task.connectionId && !ids.has(task.connectionId))) {
    context.addIssue({ code: 'custom', message: 'missingConnection' });
  }
});

export type ConfigurationSnapshot = z.infer<typeof configurationSchema>;
const backupSchema = z.object({
  format: z.literal('evesense.configuration'),
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  configuration: configurationSchema,
}).strict();
export type ConfigurationBackup = z.infer<typeof backupSchema>;

export function pickConfiguration(state: unknown): ConfigurationSnapshot {
  const parsed = configurationSchema.parse(state);
  // Explicit undefined values clear old overrides when a backup has no override.
  return {
    ...parsed,
    customCardRadius: parsed.customCardRadius,
    headerBorderRadius: parsed.headerBorderRadius,
    headerTitleColor: parsed.headerTitleColor,
    headerSubtitleColor: parsed.headerSubtitleColor,
    headerTintColor: parsed.headerTintColor,
    headerBgColor: parsed.headerBgColor,
  };
}

export function createConfigurationBackup(state: unknown): string {
  const text = JSON.stringify({
    format: 'evesense.configuration', version: 1,
    exportedAt: new Date().toISOString(), configuration: withoutDeviceCredentials(pickConfiguration(state)),
  }, null, 2);
  if (text.length > MAX_BACKUP_LENGTH) throw new Error('backupTooLarge');
  return text;
}

export function parseConfigurationBackup(text: string): ConfigurationBackup {
  if (text.length > MAX_BACKUP_LENGTH) throw new Error('backupTooLarge');
  const parsed = backupSchema.parse(JSON.parse(text));
  return { ...parsed, configuration: withoutDeviceCredentials(pickConfiguration(parsed.configuration)) };
}

function withoutDeviceCredentials(configuration: ConfigurationSnapshot): ConfigurationSnapshot {
  return {
    ...configuration,
    connections: configuration.connections.map(item =>
      item.provider === 'gateway' && item.deviceId
        ? { ...item, deviceId: undefined, deviceName: undefined, pairedAt: undefined,
            authHeaderKey: undefined, authHeaderValue: undefined, signingSecret: undefined,
            encryptionEnabled: false, encryptionKey: undefined }
        : item),
  };
}
