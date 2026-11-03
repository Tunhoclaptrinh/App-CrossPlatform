import type { AutomationConnection, QuickTask, TriggerSource } from '@/types/evesense';
import { cryptoHelper } from '@/utils/crypto';
import { parseReceiptText } from '@/services/ai/localParser';
import { offlineQueue } from './offlineQueue';

export interface SensorContext {
  motion?: 'shake_detected' | 'stationary' | 'double_tap';
  batteryLevel?: number;
  hapticFeedback?: boolean;
  location?: { lat: number; lng: number; altitude?: number };
  ambientNoiseDb?: number;
}

export interface DispatchTaskPayload {
  note?: string;
  capturedAt?: string;
  triggerSource?: TriggerSource;
  sensorContext?: SensorContext;
  data?: Record<string, unknown>;
  imageUri?: string;
  imageBase64?: string;
}

export interface DispatchResult {
  success: boolean;
  status?: number;
  message: string;
  data?: unknown;
}

/**
 * Performs a lightweight HTTP POST test ping to verify endpoint reachability and credentials.
 */
export async function testConnectionPing(
  connection: Pick<AutomationConnection, 'provider' | 'webhookUrl' | 'authHeaderKey' | 'authHeaderValue'>,
): Promise<{ success: boolean; status?: number; message: string }> {
  if (connection.provider === 'device') {
    return { success: true, message: 'Thiết bị cục bộ luôn sẵn sàng' };
  }

  const url = connection.webhookUrl.trim();
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return {
      success: false,
      message: 'URL webhook không hợp lệ (cần bắt đầu bằng http:// hoặc https://)',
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
      headers[connection.authHeaderKey.trim()] = connection.authHeaderValue.trim();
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
      message: `Máy chủ trả về HTTP ${response.status} (${response.statusText || 'Lỗi'})`,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      return { success: false, message: 'Hết thời gian chờ phản hồi (Timeout 8s)' };
    }
    const message = err instanceof Error ? err.message : 'Không thể gửi request';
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
  // Local device handling (100% Standalone & Offline Ready)
  if (!connection || connection.provider === 'device') {
    const localEntity = parseReceiptText(payload.note || task.name);
    await offlineQueue.enqueue(task, payload, { ...localEntity });
    const formatted = localEntity.formattedAmount ? ` (${localEntity.formattedAmount})` : '';
    return {
      success: true,
      message: `Đã lưu trữ độc lập trên thiết bị${formatted}`,
      data: { taskId: task.id, local: true, timestamp: new Date().toISOString(), entity: localEntity },
    };
  }

  const url = connection.webhookUrl.trim();
  if (!url) {
    return {
      success: false,
      message: 'Chưa cấu hình Webhook URL cho kết nối này',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'EveSense-Mobile/1.0',
    };

    if (connection.authHeaderKey && connection.authHeaderValue) {
      headers[connection.authHeaderKey.trim()] = connection.authHeaderValue.trim();
    }

    if (connection.deviceId) {
      headers['x-evesense-device-id'] = connection.deviceId;
    }

    const dispatchBody = {
      event: 'evesense.task.triggered',
      taskId: task.id,
      taskName: task.name,
      templateId: task.templateId,
      triggerSource: payload.triggerSource || 'manual_fab',
      sensorContext: payload.sensorContext || {
        motion: 'stationary',
        batteryLevel: 90,
        hapticFeedback: true,
      },
      provider: connection.provider,
      connectionName: connection.name,
      timestamp: new Date().toISOString(),
      note: payload.note || '',
      capturedAt: payload.capturedAt || new Date().toISOString(),
      data: payload.data || {},
      hasImage: Boolean(payload.imageBase64 || payload.imageUri),
    };

    let bodyToSend: unknown = dispatchBody;

    // Hỗ trợ mã hóa đầu cuối E2EE cho EveSense Gateway Container
    if (connection.provider === 'gateway' && connection.encryptionEnabled) {
      const secretKey = connection.encryptionKey || 'rn_base_default_key';
      const encrypted = cryptoHelper.encryptForServer(JSON.stringify(dispatchBody), secretKey);
      const timestamp = Date.now();
      const nonce = Math.random().toString(36).substring(2, 12) + Date.now().toString(36);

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

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyToSend),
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
      return {
        success: true,
        status: response.status,
        message: `Đã gửi thành công tới ${connection.name} (HTTP ${response.status})`,
        data: responseData,
      };
    }

    return {
      success: false,
      status: response.status,
      message: `Máy chủ ${connection.provider} trả về HTTP ${response.status}`,
      data: responseData,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    // Offline resilience: enqueue event locally so data is never lost
    try {
      const localEntity = parseReceiptText(payload.note || task.name);
      await offlineQueue.enqueue(task, payload, { ...localEntity, fallbackOffline: true });
    } catch {
      // ignore local queue errors
    }

    if (err instanceof Error && err.name === 'AbortError') {
      return { success: false, message: 'Hết thời gian chờ phản hồi (Timeout 12s). Đã lưu hàng đợi ngoại tuyến.' };
    }
    const message = err instanceof Error ? err.message : 'Không thể kết nối';
    return { success: false, message: `Lỗi kết nối (${message}). Đã lưu vào hàng đợi ngoại tuyến an toàn.` };
  }
}

