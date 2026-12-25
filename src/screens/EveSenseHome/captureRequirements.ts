import { PRACTICAL_TEMPLATE_INFO, type PracticalTemplateId } from '@/constants/practicalTemplates';
import type { EveSenseInput, EveSenseTemplateId } from '@/types/evesense';
import type { CaptureDraft } from './types';
import { hasCaptureFieldContent } from '@/services/evesense/workflowFields';

export function missingCaptureInput(
  templateId: EveSenseTemplateId | undefined,
  capture: CaptureDraft,
) {
  if (templateId === 'expense_evidence' && !capture.imageBase64) return 'photo';
  const hasText = Boolean(capture.note.trim()) || hasCaptureFieldContent(capture.fields);
  if (templateId === 'conversation_journal' && !hasText)
    return 'text';
  if (templateId === 'document_archive' && !capture.files?.length)
    return 'file';
  if (
    templateId === 'field_report' &&
    (!capture.imageBase64 || !hasText)
  )
    return 'field';
  const practical = PRACTICAL_TEMPLATE_INFO[templateId as PracticalTemplateId];
  if (practical?.textInstead && hasText) return undefined;
  return practical?.inputs.find(input => !provided(input, capture)) && missingCode(practical.inputs, capture);
}

function provided(input: EveSenseInput, capture: CaptureDraft) {
  if (input === 'photo') return Boolean(capture.imageBase64);
  if (input === 'file') return Boolean(capture.files?.length);
  return Boolean(capture.note.trim()) || hasCaptureFieldContent(capture.fields);
}

/** Same codes the built-in templates use, so the screen shows the matching message. */
function missingCode(inputs: readonly EveSenseInput[], capture: CaptureDraft) {
  if (inputs.length > 1) return 'field';
  if (provided(inputs[0], capture)) return undefined;
  return inputs[0] === 'photo' ? 'photo' : inputs[0] === 'file' ? 'file' : 'text';
}
