import { PRACTICAL_TEMPLATE_INFO, type PracticalTemplateId } from '@/constants/practicalTemplates';
import type { EveSenseInput, EveSenseTemplateId } from '@/types/evesense';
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
  const practical = PRACTICAL_TEMPLATE_INFO[templateId as PracticalTemplateId];
  return practical?.inputs.find(input => !provided(input, capture)) && missingCode(practical.inputs, capture);
}

function provided(input: EveSenseInput, capture: CaptureDraft) {
  if (input === 'photo') return Boolean(capture.imageBase64);
  if (input === 'file') return Boolean(capture.files?.length);
  return Boolean(capture.note.trim());
}

/** Same codes the built-in templates use, so the screen shows the matching message. */
function missingCode(inputs: readonly EveSenseInput[], capture: CaptureDraft) {
  if (inputs.length > 1) return 'field';
  if (provided(inputs[0], capture)) return undefined;
  return inputs[0] === 'photo' ? 'photo' : inputs[0] === 'file' ? 'file' : 'text';
}
