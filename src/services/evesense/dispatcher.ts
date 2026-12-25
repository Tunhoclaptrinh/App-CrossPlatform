import type {
  AutomationConnection,
  ConnectionTestCode,
  QuickTask,
  TriggerSource,
  RoutingMode,
  InferredIntent,
} from '@/types/evesense';
import {
  classifyEndpoint,
  CryptoUnavailableError,
  generateNonce,
  nowSeconds,
  resolveConnection,
  sealForGateway,
  signedHeaders,
  TIMESTAMP_HEADER,
} from '@/services/security';
import { parseReceiptText } from '@/services/ai/localParser';
import { offlineQueue } from './offlineQueue';
import { generateId } from '@/utils/id';
import { resolveIntent } from './intentRouter';
import { parseImageDataUri } from './media';
import type { ImageMimeType } from './media';
import { Platform } from 'react-native';
import i18n from '@/i18n';
import { classifyCloudResponse } from './deliveryStatus';
import { isGatewayRefusal, reportGatewayRevoked } from './deviceRevocation';
import { isGatewayWorkflowSignedOut } from './gatewayWorkflowAccess';
import type { ProcessingState } from './deliveryStatus';
import { serializeFileAttachments, fileGeminiParts } from './fileAttachments';
import type { AttachmentBytes } from './fileAttachments';
import { MAX_WEBHOOK_BYTES, utf8ByteLength } from './payloadLimits';
import { hitlStore, parseHitlRequest } from './hitl';
import type { HistoryMessage } from './chatTurns';
import { compressImageToWebp } from '@/services/device';
import type { HitlRecord } from './hitl';
import type { ArchiveMessage } from './evidenceArchive';
import { serializeArchiveConversation } from './evidenceArchive';

export interface SensorContext {
  motion?: 'shake_detected' | 'stationary' | 'double_tap';
  batteryLevel?: number;
  hapticFeedback?: boolean;
  location?: { lat: number; lng: number; altitude?: number };
  ambientNoiseDb?: number;
}

export interface DispatchTaskPayload {
  /** Earlier turns of the chat, sent only to the connection that already has them. */
  history?: HistoryMessage[];
  conversation?: ArchiveMessage[];
  eventId?: string;
  routingMode?: RoutingMode;
  inferredIntent?: InferredIntent;
  confidenceScore?: number;
  transcript?: string;
  note?: string;
  capturedAt?: string;
  triggerSource?: TriggerSource;
  sensorContext?: SensorContext;
  data?: Record<string, unknown>;
  imageUri?: string;
  imageBase64?: string;
  imageMimeType?: ImageMimeType;
  files?: AttachmentBytes[];
}

export interface DispatchResult {
  remoteAttempted?: boolean;
  archive?: { id: string; localSaved: boolean; cloudSaved: boolean; pending: boolean };
  success: boolean;
  status?: number;
  message: string;
  data?: unknown;
  delivery?: 'local' | 'remote' | 'queued';
  processingState?: ProcessingState;
  historySaved?: boolean;
  /** Seconds from a 429/503 `Retry-After` header. */
  retryAfterSeconds?: number;
  /** A validated confirmation request returned by the webhook (SRS §7.4). */
  hitl?: HitlRecord;
}

/** Writes the media part of a multipart upload to the app cache (deleted after sending). */
async function writeTempMedia(eventId: string, base64: string, extension: string): Promise<string> {
  const { Dirs, FileSystem } = require('react-native-file-access') as typeof import('react-native-file-access');
  const path = `${Dirs.CacheDir}/evesense-${eventId.replace(/[^A-Za-z0-9_-]/g, '')}.${extension}`;
  await FileSystem.writeFile(path, base64, 'base64');
  return `file://${path}`;
}

function removeTempMedia(uri?: string) {
  if (!uri) return;
  const { FileSystem } = require('react-native-file-access') as typeof import('react-native-file-access');
  FileSystem.unlink(uri.replace(/^file:\/\//, '')).catch(() => undefined);
}

/** SRS FR-TXN-09: connection timeout. */
export const REQUEST_TIMEOUT_MS = 10_000;
/** A capture also waits for the reply, and an AI reading a photo needs longer. */
export const REPLY_TIMEOUT_MS = 30_000;
/** SRS FR-TXN-05: automatic retry delays (5 s, 30 s, 2 min, 10 min, 1 h), then manual. */
export const RETRY_BACKOFF_SECONDS = [5, 30, 120, 600, 3600] as const;
export const MAX_AUTO_ATTEMPTS = RETRY_BACKOFF_SECONDS.length;

/** Network errors (no status), 408, 429 and 5xx retry; other 4xx never auto-retry. */
export function isRetryableStatus(status?: number) {
  return status === undefined || status === 408 || status === 429 || status >= 500;
}

/** Next attempt time for the given 0-based attempt, honouring Retry-After. */
export function nextAttemptAt(attempt: number, retryAfterSeconds?: number, now = Date.now()) {
  const base = RETRY_BACKOFF_SECONDS[Math.min(attempt, RETRY_BACKOFF_SECONDS.length - 1)];
  const wait = Math.max(base, Number.isFinite(retryAfterSeconds) ? (retryAfterSeconds as number) : 0);
  return new Date(now + wait * 1000).toISOString();
}
const errorText = (key: string, values?: Record<string, unknown>): string =>
  i18n.t(`evesense.delivery.errors.${key}`, values);

/**
 * Performs a lightweight HTTP POST test ping to verify endpoint reachability and credentials.
 */
export async function testConnectionPing(
  input: Pick<
    AutomationConnection,
    'provider' | 'webhookUrl' | 'authHeaderKey' | 'authHeaderValue' | 'signingSecret' | 'deviceId' | 'gatewaySignedOut'
  > & { id?: string },
): Promise<{ success: boolean; status?: number; message: string; code: ConnectionTestCode }> {
  if (isGatewayWorkflowSignedOut(input)) {
    return { success: false, code: 'gatewaySignedOut', message: errorText('gatewaySignedOut') };
  }
  // Saved connections keep secrets in the Keystore vault; unsaved form values are used as is.
  const connection = input.id
    ? await resolveConnection({ ...input, id: input.id, name: '', createdAt: '', updatedAt: '' })
    : input;
  if (connection.provider === 'device') {
    return { success: true, code: 'deviceReady', message: errorText('deviceReady') };
  }

  const url = connection.webhookUrl.trim();
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return {
      success: false,
      code: 'invalidUrl',
      message: errorText('invalidUrl'),
    };
  }
  // SRS FR-PRV-03: the OS lets cleartext through for LAN gateways; public HTTP stops here.
  const kind = classifyEndpoint(url);
  if (kind === 'invalid' || kind === 'public-http') {
    const code = kind === 'invalid' ? 'invalidUrl' : 'publicHttp';
    return { success: false, code, message: errorText(code) };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'EveSense-Mobile/1.0',
    };

    if (connection.authHeaderKey && connection.authHeaderValue) {
      headers[connection.authHeaderKey.trim()] =
        connection.authHeaderValue.trim();
    }
    // The Gateway authenticates the paired device on every request, pings included.
    if (connection.deviceId) {
      headers['x-evesense-device-id'] = connection.deviceId;
    }

    const eventId = generateId();
    const payload = {
      event: 'evesense.ping',
      event_type: 'ping',
      event_id: eventId,
      provider: connection.provider,
      timestamp: new Date().toISOString(),
      source: 'EveSense Android Client',
      message: 'Ping test from EveSense Universal Sensing Node',
    };
    const body = JSON.stringify(payload);
    if (connection.signingSecret) {
      Object.assign(headers, await signedHeaders(connection.signingSecret, eventId, body));
    }

    if (isGatewayWorkflowSignedOut(input)) {
      clearTimeout(timer);
      return { success: false, code: 'gatewaySignedOut', message: errorText('gatewaySignedOut') };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (response.ok || (response.status >= 200 && response.status < 300)) {
      return {
        success: true,
        status: response.status,
        code: 'pingOk',
        message: errorText('pingOk', { status: response.status }),
      };
    }

    return {
      success: false,
      status: response.status,
      code: 'pingHttp',
      message: errorText('pingHttp', { status: response.status }),
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        success: false,
        code: 'timeout',
        message: errorText('timeout', { seconds: REQUEST_TIMEOUT_MS / 1000 }),
      };
    }
    if (err instanceof CryptoUnavailableError) {
      return { success: false, code: 'cryptoUnavailable', message: errorText('cryptoUnavailable') };
    }
    // The raw platform text ("Network request failed") means nothing to people.
    return { success: false, code: 'network', message: errorText('network') };
  }
}

/**
 * Dispatches a multimodal task event to the bound connection endpoint (Make, n8n, Zapier, Custom, or Local Device).
 */
export interface DispatchOptions {
  /**
   * Default `true`: a failed remote send is saved to the offline queue. Resending
   * an item that is already queued passes `false` so a failure never duplicates it.
   */
  queueOnFailure?: boolean;
}

export async function dispatchTaskEvent(
  storedConnection: AutomationConnection | undefined,
  task: QuickTask,
  payload: DispatchTaskPayload = {},
  options: DispatchOptions = {},
): Promise<DispatchResult> {
  const connection = await resolveConnection(storedConnection);
  const routingMode = payload.routingMode ?? 'hybrid_auto';
  const transcript = payload.transcript?.trim() || payload.note?.trim() || '';
  const detection = resolveIntent(
    routingMode,
    payload.inferredIntent ?? 'auto',
    transcript,
  );
  const eventId = payload.eventId ?? generateId();
  const inputImage = payload.imageBase64
    ? payload.imageBase64.startsWith('data:')
      ? payload.imageBase64
      : `data:${payload.imageMimeType ?? 'image/jpeg'};base64,${
          payload.imageBase64
        }`
    : payload.imageUri;
  const image = inputImage ? parseImageDataUri(inputImage) : undefined;
  if (inputImage && !image) {
    return {
      success: false,
      message: errorText('invalidImage'),
    };
  }
  let files: ReturnType<typeof serializeFileAttachments>;
  let conversation: ArchiveMessage[] | undefined;
  try {
    files = serializeFileAttachments(payload.files ?? []);
    if (task.archive?.enabled && task.archive.includeConversation)
      conversation = serializeArchiveConversation(payload.conversation ?? []);
  } catch {
    return {
      success: false,
      message: errorText('invalidFiles'),
    };
  }
  const routedPayload: DispatchTaskPayload = {
    ...payload,
    eventId,
    conversation,
    routingMode,
    inferredIntent: detection.intent,
    confidenceScore: payload.confidenceScore ?? detection.confidence,
    transcript,
    imageUri: undefined,
    imageBase64: image?.base64,
    imageMimeType: image?.mimeType,
    files,
  };
  // The saved copy remembers where it was going, so a resend never picks another
  // connection (a chat capture's task is built on the fly and has none of its own).
  const sentTo = connection && connection.provider !== 'device' ? connection.id : undefined;
  // Local device handling (100% Standalone & Offline Ready)
  if (
    routingMode === 'edge_local' ||
    !connection ||
    connection.provider === 'device'
  ) {
    if (routingMode === 'cloud_ai') {
      return {
        success: false,
        message: errorText('cloudNeedsConnection'),
      };
    }
    const localEntity =
      detection.intent === 'expense' ? parseReceiptText(transcript) : undefined;
    try {
      await offlineQueue.enqueue(task, routedPayload, {
        ...localEntity,
        inferredIntent: detection.intent,
        localOnly: true,
      });
    } catch {
      return {
        success: false,
        message: errorText('localSaveFailed'),
      };
    }
    const formatted = localEntity?.formattedAmount
      ? ` (${localEntity.formattedAmount})`
      : '';
    return {
      success: true,
      message: `${errorText('savedOnDevice')}${formatted}`,
      delivery: 'local',
      data: {
        eventId,
        taskId: task.id,
        local: true,
        inferredIntent: detection.intent,
        timestamp: new Date().toISOString(),
        entity: localEntity,
      },
    };
  }

  if (isGatewayWorkflowSignedOut(connection)) {
    return { success: false, message: errorText('gatewaySignedOut') };
  }

  const url = connection.webhookUrl.trim();
  if (!url) {
    return {
      success: false,
      message: errorText('missingUrl'),
    };
  }
  const queuedPayload = connection.provider === 'gateway'
    ? { ...routedPayload, data: { ...routedPayload.data, connectionId: connection.id } }
    : routedPayload;

  if (
    connection.provider === 'gateway' &&
    connection.encryptionEnabled &&
    !connection.encryptionKey?.trim()
  ) {
    return {
      success: false,
      message: errorText('gatewayKeyMissing'),
    };
  }

  // SRS FR-PRV-03 (imported or older connections): keep the content, never send it over public HTTP.
  const endpoint = classifyEndpoint(url);
  if (endpoint === 'invalid' || endpoint === 'public-http') {
    const reason = errorText(endpoint === 'invalid' ? 'invalidUrl' : 'publicHttp');
    if (options.queueOnFailure === false) {
      return { success: false, message: `${reason} ${errorText('stillQueued')}` };
    }
    const queued = await offlineQueue
      .enqueue(
        task,
        queuedPayload,
        {
          ...(routingMode !== 'cloud_ai' && detection.intent === 'expense' ? parseReceiptText(transcript) : undefined),
          fallbackOffline: true,
        },
        { status: 'failed', connectionId: sentTo },
      )
      .then(() => true, () => false);
    return {
      success: false,
      delivery: queued ? 'queued' : undefined,
      message: `${reason} ${errorText(queued ? 'keptCheckSettings' : 'queueFailed')}`,
    };
  }

  const keepQueued = options.queueOnFailure === false;
  let outboxed = false;
  let outboxWriteFailed = false;
  let tempMedia: string | undefined;
  const outboxEntity = () =>
    routingMode !== 'cloud_ai' && detection.intent === 'expense'
      ? parseReceiptText(transcript)
      : undefined;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REPLY_TIMEOUT_MS);
  let remoteAttempted = false;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'EveSense-Mobile/1.0',
    };

    if (connection.authHeaderKey && connection.authHeaderValue) {
      headers[connection.authHeaderKey.trim()] =
        connection.authHeaderValue.trim();
    }

    if (connection.deviceId) {
      headers['x-evesense-device-id'] = connection.deviceId;
    }

    // SRS FR-CAP-05: re-encode the photo as WebP (< 300 KB) for upload when possible.
    const webp = image ? await compressImageToWebp(image.base64) : undefined;
    const upload = image
      ? webp
        ? { base64: webp.base64, mimeType: 'image/webp', bytes: webp.bytes, sha256: webp.sha256, oversize: webp.oversize }
        : { base64: image.base64, mimeType: image.mimeType as string }
      : undefined;
    const textPart = {
      text: JSON.stringify({
        ...(payload.history?.length ? { history: payload.history } : null),
        transcript,
        inferredIntent: detection.intent,
        taskName: task.name,
        timestamp: new Date().toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    };

    const dispatchBody = {
      archive: task.archive?.enabled && task.archive.destination !== 'local' ? {
        enabled: true, policyId: task.archive.policyId,
        includeConversation: task.archive.includeConversation, includeImages: task.archive.includeImages,
        extraFileCount: files.length,
      } : undefined,
      conversation: task.archive?.enabled && task.archive.destination !== 'local' && task.archive.includeConversation
        ? conversation : undefined,
      history: payload.history?.length ? payload.history : undefined,
      eventId,
      routingMode,
      inferredIntent: detection.intent,
      confidenceScore: routedPayload.confidenceScore,
      context: {
        platform: Platform.OS,
        deviceId: connection.deviceId,
        ...payload.sensorContext,
      },
      image: upload
        ? { base64: upload.base64, mimeType: upload.mimeType }
        : undefined,
      imageBase64: upload?.base64,
      imageMimeType: upload?.mimeType,
      // SRS §7.2 media metadata (sha256/size only when the WebP step ran).
      media: upload
        ? {
            mime_type: upload.mimeType,
            size_bytes: upload.bytes,
            sha256: upload.sha256,
            oversize: upload.oversize,
          }
        : undefined,
      voice: transcript ? { transcript } : undefined,
      files,
      geminiParts: [
        textPart,
        ...(upload
          ? [{ inlineData: { mimeType: upload.mimeType, data: upload.base64 } }]
          : []),
        ...fileGeminiParts(payload.files ?? []),
      ],
      event: 'evesense.task.triggered',
      event_type: 'capture',
      taskId: task.id,
      taskName: task.name,
      templateId: task.templateId,
      triggerSource: payload.triggerSource || 'manual_fab',
      sensorContext: payload.sensorContext || {},
      provider: connection.provider,
      connectionName: connection.name,
      timestamp: new Date().toISOString(),
      note: payload.note || '',
      capturedAt: payload.capturedAt || new Date().toISOString(),
      data: payload.data || {},
      hasImage: Boolean(image),
    };

    let bodyToSend: unknown = dispatchBody;
    const sentAt = nowSeconds();

    // End-to-end encryption for the EveSense Gateway: AES-256-GCM (evesense-aead-v1).
    if (connection.provider === 'gateway' && connection.encryptionEnabled) {
      const envelope = await sealForGateway(connection.encryptionKey!, JSON.stringify(dispatchBody), {
        deviceId: connection.deviceId || 'dev_mobile',
        eventId,
        timestamp: sentAt,
      });
      headers['x-evesense-encrypted'] = 'true';
      headers['x-evesense-nonce'] = envelope.nonce;
      headers[TIMESTAMP_HEADER] = String(sentAt);
      bodyToSend = envelope;
    } else {
      headers['x-evesense-nonce'] = await generateNonce();
    }

    // SRS §7.1: optional multipart (metadata JSON + binary media); encrypted Gateway stays JSON.
    const multipart =
      connection.payloadFormat === 'multipart' &&
      upload !== undefined &&
      !(connection.provider === 'gateway' && connection.encryptionEnabled);
    const serialized = multipart
      ? JSON.stringify({
          ...dispatchBody,
          image: undefined,
          imageBase64: undefined,
          geminiParts: [textPart, ...fileGeminiParts(payload.files ?? [])],
        })
      : JSON.stringify(bodyToSend);
    let fetchBody: string | FormData = serialized;
    if (multipart) {
      tempMedia = await writeTempMedia(eventId, upload.base64, upload.mimeType.split('/')[1]);
      const form = new FormData();
      form.append('metadata', serialized);
      form.append('media', { uri: tempMedia, type: upload.mimeType, name: `${eventId}.${upload.mimeType.split('/')[1]}` } as unknown as Blob);
      delete headers['Content-Type'];
      fetchBody = form;
    }
    if (utf8ByteLength(serialized) > MAX_WEBHOOK_BYTES) {
      clearTimeout(timer);
      return {
        success: false,
        message: errorText('tooLarge'),
      };
    }
    // SRS §7.3: sign the exact bytes that are sent (every provider).
    if (connection.signingSecret) {
      Object.assign(headers, await signedHeaders(connection.signingSecret, eventId, serialized, sentAt));
    } else {
      headers['x-evesense-event-id'] = eventId;
    }
    // SRS FR-TXN-03: persist to the outbox before the request leaves the device.
    if (!keepQueued) {
      try {
        await offlineQueue.enqueue(task, queuedPayload, { ...outboxEntity(), fallbackOffline: true }, { status: 'syncing', connectionId: sentTo });
        outboxed = true;
      } catch {
        // Outbox full or unwritable: still send, but report honestly if this fails too.
        outboxWriteFailed = true;
      }
    }
    if (isGatewayWorkflowSignedOut(connection)) {
      clearTimeout(timer);
      removeTempMedia(tempMedia);
      if (outboxed) await offlineQueue.update(eventId, { status: 'pending' }).catch(() => undefined);
      return { success: false, delivery: outboxed ? 'queued' : undefined, message: errorText('gatewaySignedOut') };
    }
    remoteAttempted = true;
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: fetchBody,
      signal: controller.signal,
    });

    clearTimeout(timer);
    removeTempMedia(tempMedia);

    let responseData: unknown = null;
    try {
      responseData = await response.json();
    } catch {
      // response could be plain text
    }

    if (response.ok || (response.status >= 200 && response.status < 300)) {
      // Delivered (SRS FR-TXN-08): leave the outbox whatever the business status.
      if (outboxed) await offlineQueue.remove(eventId).catch(() => undefined);
      // HITL (SRS §7.4): a valid confirmation request is kept as "awaiting" right away.
      const hitlRequest = parseHitlRequest(responseData, url);
      if (hitlRequest) {
        const record: HitlRecord = {
          eventId,
          connectionId: connection.id,
          taskName: task.name,
          request: hitlRequest,
          receivedAt: new Date().toISOString(),
          status: 'awaiting',
        };
        await hitlStore.save(record).catch(() => undefined);
        return {
          success: true,
          delivery: 'remote',
          status: response.status,
          processingState: 'accepted',
          remoteAttempted,
          hitl: record,
          message: hitlRequest.title,
          data: responseData,
        };
      }
      const processingState = classifyCloudResponse(responseData, eventId);
      if (processingState === 'review_required') {
        return {
          success: false,
          status: response.status,
          delivery: 'remote',
          data: responseData,
          processingState, remoteAttempted,
          message: errorText('reviewRequired'),
        };
      }
      if (processingState === 'remote_error' || processingState === 'unknown') {
        return {
          success: false,
          status: response.status,
          delivery: 'remote',
          data: responseData,
          processingState, remoteAttempted,
          message:
            processingState === 'unknown'
              ? i18n.t('evesense.delivery.mismatchResponse')
              : i18n.t('evesense.delivery.businessErrorResponse'),
        };
      }
      return {
        success: true,
        delivery: 'remote',
        status: response.status,
        processingState, remoteAttempted,
        message:
          processingState === 'completed'
            ? i18n.t('evesense.delivery.completedResponse', {
                destination: connection.name,
                status: response.status,
              })
            : i18n.t('evesense.delivery.acceptedResponse', {
                status: response.status,
              }),
        data: responseData,
      };
    }

    const retryAfter = Number(response.headers?.get?.('Retry-After'));
    const retryAfterSeconds = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined;
    const retryable = isRetryableStatus(response.status);
    // 401/403 is never retried (not retryable); flag the paired device as refused.
    if (connection.id && isGatewayRefusal(connection, response.status)) reportGatewayRevoked(connection.id);
    if (outboxed) {
      await offlineQueue
        .update(eventId, retryable
          ? { status: 'pending', nextAttemptAt: nextAttemptAt(0, retryAfterSeconds), autoAttempts: 0, lastHttpStatus: response.status }
          : { status: 'failed', lastHttpStatus: response.status })
        .catch(() => undefined);
    }
    return {
      success: false,
      status: response.status,
      processingState: 'remote_error', remoteAttempted,
      delivery: outboxed ? 'queued' : undefined,
      retryAfterSeconds,
      message: [
        errorText('serverHttp', { destination: connection.name, status: response.status }),
        outboxed ? errorText(retryable ? 'keptRetrying' : 'keptCheckSettings') : '',
      ]
        .filter(Boolean)
        .join(' '),
      data: responseData,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    removeTempMedia(tempMedia);
    if (err instanceof CryptoUnavailableError) {
      // Never send unsigned/unencrypted instead; the draft stays with the user.
      return { success: false, remoteAttempted, message: errorText('cryptoUnavailable') };
    }
    // Offline resilience: the outbox copy is kept and retried automatically.
    let queued = false;
    if (outboxed) {
      queued = await offlineQueue
        .update(eventId, { status: 'pending', nextAttemptAt: nextAttemptAt(0), autoAttempts: 0, lastError: 'network' })
        .then(() => true, () => false);
    } else if (!keepQueued && !outboxWriteFailed) {
      try {
        await offlineQueue.enqueue(
          task,
          queuedPayload,
          { ...outboxEntity(), fallbackOffline: true },
          { status: 'pending', nextAttemptAt: nextAttemptAt(0), connectionId: sentTo },
        );
        queued = true;
      } catch {
        /* Report the failed save honestly below. */
      }
    }
    const suffix = errorText(
      keepQueued ? 'stillQueued' : queued ? 'queuedForRetry' : 'queueFailed',
    );
    const reason =
      err instanceof Error && err.name === 'AbortError'
        ? errorText('timeout', { seconds: REPLY_TIMEOUT_MS / 1000 })
        : errorText('network');
    return {
      success: false,
      delivery: queued ? 'queued' : undefined, remoteAttempted,
      message: `${reason} ${suffix}`,
    };
  }
}
