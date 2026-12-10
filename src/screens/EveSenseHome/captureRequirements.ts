import type { EveSenseTemplateId } from '@/types/evesense';
import type { CaptureDraft } from './types';

export function missingCaptureInput(
  templateId: EveSenseTemplateId | undefined,
  capture: CaptureDraft,
) {
  if (templateId === 'expense_evidence' && !capture.imageBase64) return 'photo';
  if (templateId === 'conversation_journal' && !capture.note.trim())
    return 'text';
  if (templateId === 'document_archive' && !capture.files?.length)
    return 'file';
  if (
    templateId === 'field_report' &&
    (!capture.imageBase64 || !capture.note.trim())
  )
    return 'field';
  return undefined;
}
