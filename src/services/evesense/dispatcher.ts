import type {
  AutomationConnection,
  QuickTask,
  TriggerSource,
  RoutingMode,
  InferredIntent,
} from '@/types/evesense';
import { cryptoHelper } from '@/utils/crypto';
import { parseReceiptText } from '@/services/ai/localParser';
import { offlineQueue } from './offlineQueue';
import { generateId } from '@/utils/id';
import { resolveIntent } from './intentRouter';
import { parseImageDataUri } from './media';
import type { ImageMimeType } from './media';
import { Platform } from 'react-native';
import i18n from '@/i18n';
import { classifyCloudResponse } from './deliveryStatus';
import type { ProcessingState } from './deliveryStatus';
import { serializeFileAttachments, fileGeminiParts } from './fileAttachments';
import type { AttachmentBytes } from './fileAttachments';
import { MAX_WEBHOOK_BYTES, utf8ByteLength } from './payloadLimits';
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
}

/**
 * Performs a lightweight HTTP POST test ping to verify endpoint reachability and credentials.
 */
export async function testConnectionPing(
  connection: Pick<
    AutomationConnection,
    'provider' | 'webhookUrl' | 'authHeaderKey' | 'authHeaderValue'
  >,
): Promise<{ success: boolean; status?: number; message: string }> {
  if (connection.provider === 'device') {
    return { success: true, message: 'Thiết bị cục bộ luôn sẵn sàng' };
  }

  const url = connection.webhookUrl.trim();
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return {
      success: false,
      message:
        'URL webhook không hợp lệ (cần bắt đầu bằng http:// hoặc https://)',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'EveSense-Mobile/1.0',
    };

    if (connection.authHeaderKey && connection.authHeaderValue) {
      headers[connection.authHeaderKey.trim()] =
        connection.authHeaderValue.trim();
    }

    const payload = {
      event: 'evesense.ping',
      provider: connection.provider,
      timestamp: new Date().toISOString(),
      source: 'EveSense Android Client',
      message: 'Ping test from EveSense Universal Sensing Node',
    };

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (response.ok || (response.status >= 200 && response.status < 300)) {
      return {
        success: true,
        status: response.status,
        message: `Kết nối thành công (HTTP ${response.status} OK)`,
      };
    }

    return {
      success: false,
      status: response.status,
      message: `Máy chủ trả về HTTP ${response.status} (${
        response.statusText || 'Lỗi'
      })`,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        success: false,
        message: 'Hết thời gian chờ phản hồi (Timeout 8s)',
      };
    }
    const message =
      err instanceof Error ? err.message : 'Không thể gửi request';
    return { success: false, message: `Lỗi kết nối: ${message}` };
  }
}

/**
 * Dispatches a multimodal task event to the bound connection endpoint (Make, n8n, Zapier, Custom, or Local Device).
 */
export async function dispatchTaskEvent(
  connection: AutomationConnection | undefined,
  task: QuickTask,
  payload: DispatchTaskPayload = {},
): Promise<DispatchResult> {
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
      message:
        'Ảnh cần dữ liệu JPEG/PNG base64 hợp lệ, tối đa 5 MB. Đường dẫn trên máy chưa thể gửi tới Cloud.',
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
      message: 'Tệp đính kèm không hợp lệ hoặc vượt giới hạn 3 tệp, 2 MB/tệp.',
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
  // Local device handling (100% Standalone & Offline Ready)
  if (
    routingMode === 'edge_local' ||
    !connection ||
    connection.provider === 'device'
  ) {
    if (routingMode === 'cloud_ai') {
      return {
        success: false,
        message:
          'Chế độ Cloud cần kết nối webhook. Hãy cấu hình kết nối trong Cài đặt.',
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
        message: 'Chưa lưu được trên thiết bị. Hãy giữ nội dung và thử lại.',
      };
    }
    const formatted = localEntity?.formattedAmount
      ? ` (${localEntity.formattedAmount})`
      : '';
    return {
      success: true,
      message: `Đã lưu trữ độc lập trên thiết bị${formatted}`,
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

  const url = connection.webhookUrl.trim();
  if (!url) {
    return {
      success: false,
      message: 'Chưa cấu hình Webhook URL cho kết nối này',
    };
  }

  if (
    connection.provider === 'gateway' &&
    connection.encryptionEnabled &&
    !connection.encryptionKey?.trim()
  ) {
    return {
      success: false,
      message:
        'Kết nối Gateway bật mã hóa nhưng chưa có khóa. Hãy kiểm tra cấu hình.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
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

    const dispatchBody = {
      archive: task.archive?.enabled && task.archive.destination !== 'local' ? {
        enabled: true, policyId: task.archive.policyId,
        includeConversation: task.archive.includeConversation, includeImages: task.archive.includeImages,
        extraFileCount: files.length,
      } : undefined,
      conversation: task.archive?.enabled && task.archive.destination !== 'local' && task.archive.includeConversation
        ? conversation : undefined,
      eventId,
      routingMode,
      inferredIntent: detection.intent,
      confidenceScore: routedPayload.confidenceScore,
      context: {
        platform: Platform.OS,
        deviceId: connection.deviceId,
        ...payload.sensorContext,
      },
      image: image
        ? { base64: image.base64, mimeType: image.mimeType }
        : undefined,
      imageBase64: image?.base64,
      imageMimeType: image?.mimeType,
      voice: transcript ? { transcript } : undefined,
      files,
      geminiParts: [
        {
          text: JSON.stringify({
            transcript,
            inferredIntent: detection.intent,
            taskName: task.name,
            timestamp: new Date().toISOString(),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        },
        ...(image
          ? [{ inlineData: { mimeType: image.mimeType, data: image.base64 } }]
          : []),
        ...fileGeminiParts(payload.files ?? []),
      ],
      event: 'evesense.task.triggered',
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
    headers['x-evesense-event-id'] = eventId;

    // Hỗ trợ mã hóa đầu cuối E2EE cho EveSense Gateway Container
    if (connection.provider === 'gateway' && connection.encryptionEnabled) {
      const secretKey = connection.encryptionKey!;
      const encrypted = cryptoHelper.encryptForServer(
        JSON.stringify(dispatchBody),
        secretKey,
      );
      const timestamp = Date.now();
      const nonce =
        Math.random().toString(36).substring(2, 12) + Date.now().toString(36);

      headers['x-evesense-encrypted'] = 'true';
      headers['x-evesense-timestamp'] = String(timestamp);
      headers['x-evesense-nonce'] = nonce;

      bodyToSend = {
        protocol: 'evesense-e2ee-v1',
        deviceId: connection.deviceId || 'dev_mobile',
        timestamp,
        nonce,
        iv: encrypted.iv,
        salt: encrypted.salt,
        ciphertext: encrypted.ciphertext,
        tag: encrypted.tag,
        combined: encrypted.combined,
      };
    }

    const serialized = JSON.stringify(bodyToSend);
    if (utf8ByteLength(serialized) > MAX_WEBHOOK_BYTES) {
      clearTimeout(timer);
      return {
        success: false,
        message:
          'Gói gửi vượt 5 MB sau mã hóa base64. Hãy giảm kích thước ảnh hoặc gỡ bớt tệp; nội dung đang soạn được giữ lại.',
      };
    }
    remoteAttempted = true;
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: serialized,
      signal: controller.signal,
    });

    clearTimeout(timer);

    let responseData: unknown = null;
    try {
      responseData = await response.json();
    } catch {
      // response could be plain text
    }

    if (response.ok || (response.status >= 200 && response.status < 300)) {
      const processingState = classifyCloudResponse(responseData, eventId);
      if (processingState === 'review_required') {
        return {
          success: false,
          status: response.status,
          delivery: 'remote',
          data: responseData,
          processingState, remoteAttempted,
          message:
            'Cần bổ sung thông tin trước khi thực hiện. Hãy xem phản hồi và chỉnh sửa nội dung.',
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

    return {
      success: false,
      status: response.status,
      processingState: 'remote_error', remoteAttempted,
      message: `Máy chủ ${connection.provider} trả về HTTP ${response.status}`,
      data: responseData,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    // Offline resilience: enqueue event locally so data is never lost
    let queued = false;
    try {
      const localEntity =
        routingMode !== 'cloud_ai' && detection.intent === 'expense'
          ? parseReceiptText(transcript)
          : undefined;
      await offlineQueue.enqueue(task, routedPayload, {
        ...localEntity,
        fallbackOffline: true,
      });
      queued = true;
    } catch {
      /* Report the failed save honestly below. */
    }
    const suffix = queued
      ? 'Đã lưu hàng đợi cục bộ; chưa gửi thành công. Không tự gửi lại.'
      : 'Chưa lưu được hàng đợi. Hãy giữ nội dung và thử lại.';

    if (err instanceof Error && err.name === 'AbortError') {
      return {
        success: false,
        delivery: queued ? 'queued' : undefined, remoteAttempted,
        message: `Hết thời gian chờ phản hồi (Timeout 12s). ${suffix}`,
      };
    }
    const message = err instanceof Error ? err.message : 'Không thể kết nối';
    return {
      success: false,
      delivery: queued ? 'queued' : undefined, remoteAttempted,
      message: `Lỗi kết nối (${message}). ${suffix}`,
    };
  }
}
