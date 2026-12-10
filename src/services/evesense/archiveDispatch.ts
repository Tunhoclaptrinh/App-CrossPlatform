import i18n from '@/i18n';
import type { AutomationConnection, QuickTask } from '@/types/evesense';
import type { DispatchResult, DispatchTaskPayload } from './dispatcher';
import { evidenceArchive } from './evidenceArchiveStorage';
import type { ArchiveReceipt } from './evidenceArchive';

const fileId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{3,200}$/.test(value);
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export function readEvidenceReceipt(
  result: DispatchResult,
  task: QuickTask,
  payload: DispatchTaskPayload,
) {
  const data = object(result.data);
  const evidence = object(data.evidence);
  const ids: string[] = [];
  const linked = (value: unknown) => {
    const id = object(value).id;
    if (!fileId(id)) return false;
    ids.push(id);
    return true;
  };
  let saved =
    result.processingState === 'completed' &&
    data.eventId === payload.eventId &&
    evidence.policyId === task.archive?.policyId;
  saved = linked(evidence.requestSnapshot) && saved;
  if (task.archive?.includeImages && payload.imageBase64)
    saved = linked(evidence.image) && saved;
  const cloudFiles = Array.isArray(evidence.files) ? evidence.files : [];
  for (const file of payload.files ?? []) {
    saved =
      linked(cloudFiles.find(value => object(value).sourceId === file.id)) &&
      saved;
  }
  // No references from mismatched events/policies may enter the local gallery.
  const correlated =
    data.eventId === payload.eventId &&
    evidence.policyId === task.archive?.policyId;
  return {
    cloudSaved: Boolean(saved && new Set(ids).size === ids.length),
    ids: correlated ? [...new Set(ids)] : [],
  };
}

/** Local commit precedes dispatch. A lost receipt must never cause a second Cloud write. */
export async function dispatchWithArchive(
  connection: AutomationConnection | undefined,
  task: QuickTask,
  payload: DispatchTaskPayload,
  send: () => Promise<DispatchResult>,
): Promise<DispatchResult> {
  if (!task.archive?.enabled) return send();
  const settings = task.archive;
  const remote =
    payload.routingMode !== 'edge_local' &&
    connection &&
    connection.provider !== 'device';
  if (settings.destination === 'drive' && !remote)
    return {
      success: false,
      message: i18n.t('evesense.archive.errors.archiveCloudUnavailable'),
    };
  let entry;
  try {
    entry = await evidenceArchive.save({
      ...payload,
      eventId: payload.eventId!,
      title: task.name,
      settings,
    });
    if (remote) await evidenceArchive.markAttempted(entry.id);
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    return {
      success: false,
      message: i18n.t(`evesense.archive.errors.${code}`, {
        defaultValue: i18n.t('evesense.archive.errors.archiveSaveFailed'),
      }),
    };
  }
  const result = await send();
  // Validation rejection before fetch is safe to correct within the same event.
  if (remote && !result.remoteAttempted)
    await evidenceArchive.markAttempted(entry.id, false);
  const cloud = readEvidenceReceipt(result, task, payload);
  const data = object(result.data);
  const timestamp = new Date().toISOString();
  const receipt: ArchiveReceipt = {
    timestamp,
    processingState: result.processingState ?? result.delivery ?? 'unknown',
    httpStatus: result.status,
    cloudFileIds: cloud.ids,
    reply:
      settings.includeConversation &&
      settings.destination !== 'drive' &&
      data.eventId === payload.eventId &&
      typeof data.aiReply === 'string' &&
      data.aiReply.length <= 20000
        ? {
            id: 'assistant-reply',
            role: 'assistant',
            text: data.aiReply,
            timestamp,
          }
        : undefined,
  };
  let warning = false;
  try {
    await evidenceArchive.finish(entry.id, receipt, cloud.cloudSaved);
  } catch {
    warning = true;
  }
  const pending =
    settings.destination !== 'local' && (!cloud.cloudSaved || warning);
  const message = i18n.t(
    warning
      ? 'evesense.archive.receiptWarning'
      : pending
      ? 'evesense.archive.pending'
      : settings.destination === 'local'
      ? 'evesense.archive.localSaved'
      : 'evesense.archive.cloudSaved',
  );
  return {
    ...result,
    success:
      settings.destination === 'drive' && pending ? false : result.success,
    message: [...new Set([result.message, message].filter(Boolean))].join('\n'),
    archive: {
      id: entry.id,
      cloudSaved: cloud.cloudSaved && !warning,
      localSaved: settings.destination !== 'drive',
      pending,
    },
  };
}
