import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import type { AutomationConnection } from '@/types/evesense';
import { classifyEndpoint, resolveConnection, signedHeaders } from '@/services/security';
import { isGatewayWorkflowSignedOut } from './gatewayWorkflowAccess';

/** SRS §7.4.1 response a webhook may return to ask the user to choose. */
export interface HitlRequest {
  action: 'confirm';
  title: string;
  summary: { label: string; value: string }[];
  options: { id: string; label: string }[];
  callbackUrl: string;
  timeoutSeconds: number;
}

export type HitlStatus = 'awaiting' | 'sending' | 'sent' | 'failed' | 'expired' | 'cancelled';

export interface HitlRecord {
  eventId: string;
  connectionId: string;
  taskName: string;
  request: HitlRequest;
  receivedAt: string;
  status: HitlStatus;
  chosenOptionId?: string;
  lastError?: string;
}

/** v1.0 cap for the on-screen wait (SRS FR-HTL-04). */
export const HITL_MAX_TIMEOUT_SECONDS = 15;
const KEY = '@evesense_hitl_v1';
export const HITL_CHANGED_EVENT = 'evesense.hitl.changed';

const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max ? value.trim() : undefined;

const sameHost = (a: string, b: string) => {
  try {
    return new URL(a).host === new URL(b).host;
  } catch {
    return false;
  }
};

/**
 * Validates a webhook response (SRS FR-HTL-02). Anything off-schema returns
 * undefined and the capture simply counts as done. The callback must use HTTPS
 * (or plain HTTP only when the webhook itself is on a private network) and the
 * same host as the webhook (FR-HTL-08).
 */
export function parseHitlRequest(data: unknown, webhookUrl: string): HitlRequest | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const raw = data as Record<string, unknown>;
  if (raw.action !== 'confirm') return undefined;
  const title = text(raw.title, 60);
  const callbackUrl = text(raw.callback_url, 2048);
  if (!title || !callbackUrl) return undefined;
  const kind = classifyEndpoint(callbackUrl);
  const allowed = kind === 'https' || (kind === 'lan-http' && classifyEndpoint(webhookUrl) === 'lan-http');
  if (!allowed || !sameHost(callbackUrl, webhookUrl)) return undefined;
  const summaryRaw = raw.summary ?? [];
  const optionsRaw = raw.options;
  if (!Array.isArray(summaryRaw) || summaryRaw.length > 3) return undefined;
  if (!Array.isArray(optionsRaw) || optionsRaw.length < 2 || optionsRaw.length > 5) return undefined;
  const summary: HitlRequest['summary'] = [];
  for (const item of summaryRaw) {
    const label = text((item as Record<string, unknown>)?.label, 40);
    const value = text(String((item as Record<string, unknown>)?.value ?? ''), 120);
    if (!label || !value) return undefined;
    summary.push({ label, value });
  }
  const options: HitlRequest['options'] = [];
  for (const item of optionsRaw) {
    const id = text((item as Record<string, unknown>)?.id, 64);
    const label = text((item as Record<string, unknown>)?.label, 30);
    if (!id || !label || options.some(option => option.id === id)) return undefined;
    options.push({ id, label });
  }
  const requested = Number(raw.timeout_seconds);
  const timeoutSeconds =
    Number.isFinite(requested) && requested > 0
      ? Math.min(Math.floor(requested), HITL_MAX_TIMEOUT_SECONDS)
      : HITL_MAX_TIMEOUT_SECONDS;
  return { action: 'confirm', title, summary, options, callbackUrl, timeoutSeconds };
}

async function readAll(): Promise<HitlRecord[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as HitlRecord[]) : [];
}

async function writeAll(records: HitlRecord[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(records.slice(0, 50)));
  DeviceEventEmitter.emit(HITL_CHANGED_EVENT);
}

export const hitlStore = {
  list: readAll,
  /** Items the user still has to answer (or retry): "Chờ xác nhận". */
  async pending(): Promise<HitlRecord[]> {
    return (await readAll()).filter(record => ['awaiting', 'failed', 'sending'].includes(record.status));
  },
  async save(record: HitlRecord) {
    const records = (await readAll()).filter(item => item.eventId !== record.eventId);
    await writeAll([record, ...records]);
  },
  async update(eventId: string, patch: Partial<HitlRecord>) {
    const records = await readAll();
    await writeAll(records.map(item => (item.eventId === eventId ? { ...item, ...patch } : item)));
  },
};

export function onHitlChanged(listener: () => void) {
  const subscription = DeviceEventEmitter.addListener(HITL_CHANGED_EVENT, listener);
  return () => subscription.remove();
}

export type HitlChoiceResult = 'sent' | 'expired' | 'failed';

/**
 * POSTs the user's choice to `callback_url`, signed like a capture (§7.4.2).
 * 2xx = sent; 404/410 = expired on the workflow side; anything else = failed
 * (kept for a manual retry). The app never picks an option itself (FR-HTL-09).
 */
export async function sendHitlChoice(
  record: HitlRecord,
  optionId: string,
  connections: AutomationConnection[],
): Promise<HitlChoiceResult> {
  if (!record.request.options.some(option => option.id === optionId)) throw new Error('unknownOption');
  await hitlStore.update(record.eventId, { status: 'sending', chosenOptionId: optionId, lastError: undefined });
  const connection = await resolveConnection(connections.find(item => item.id === record.connectionId));
  const body = JSON.stringify({
    event_id: record.eventId,
    event_type: 'choice',
    option_id: optionId,
    chosen_at: new Date().toISOString(),
  });
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (connection?.authHeaderKey && connection.authHeaderValue) {
    headers[connection.authHeaderKey.trim()] = connection.authHeaderValue.trim();
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    if (connection?.signingSecret) {
      Object.assign(headers, await signedHeaders(connection.signingSecret, record.eventId, body));
    }
    if (isGatewayWorkflowSignedOut(connection)) throw new Error('gatewaySignedOut');
    const response = await fetch(record.request.callbackUrl, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    });
    if (response.status >= 200 && response.status < 300) {
      await hitlStore.update(record.eventId, { status: 'sent' });
      return 'sent';
    }
    if (response.status === 404 || response.status === 410) {
      await hitlStore.update(record.eventId, { status: 'expired' });
      return 'expired';
    }
    await hitlStore.update(record.eventId, { status: 'failed', lastError: `HTTP ${response.status}` });
    return 'failed';
  } catch (error) {
    await hitlStore.update(record.eventId, {
      status: 'failed',
      lastError: error instanceof Error ? error.message : 'network',
    });
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}
