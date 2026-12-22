import type { CaptureFields } from '@/services/evesense/captureDrafts';
import { standardFieldKey, type WorkflowField } from '@/services/evesense/workflowFields';

/** Removing a photo only clears values still owned by its automatic reading. */
export function clearPhotoAmount(fields: CaptureFields, value: string | undefined): CaptureFields {
  if (value === undefined) return fields;
  return {
    ...fields,
    amount: fields.amount === value ? undefined : fields.amount,
    workflow: fields.workflow?.map(field =>
      standardFieldKey(field.key) === 'amount' && !field.edited && field.value === value
        ? { ...field, value: '' } : field),
  };
}

/** A confirmation changes the form, while keeping this capture's compatible values and edits. */
export function changePhotoForm(fields: CaptureFields, form: WorkflowField[]): CaptureFields {
  return {
    ...fields,
    workflow: form.map(field => {
      const key = standardFieldKey(field.key);
      const previous = fields.workflow?.find(item => item.key === field.key || (key && standardFieldKey(item.key) === key));
      const value = key ? fields[key] ?? previous?.value : previous?.value;
      return { ...field, ...(value !== undefined ? { value } : {}), ...(previous?.edited ? { edited: true } : {}) };
    }),
  };
}

/**
 * A template change keeps the capture's values: matching keys move to the new
 * form, and filled values the new form has no place for stay as named fields.
 */
export function switchTemplateForm(fields: CaptureFields, form: WorkflowField[], limit: number): CaptureFields {
  const next = changePhotoForm(fields, form);
  const carried = new Set(form.map(field => field.key));
  const standard = new Set(form.map(field => standardFieldKey(field.key)).filter(Boolean));
  const custom = [...(fields.custom ?? [])];
  for (const field of fields.workflow ?? []) {
    const key = standardFieldKey(field.key);
    // Standard values live on the capture itself and are not lost with the form.
    if (carried.has(field.key) || (key && (standard.has(key) || fields[key] !== undefined)) || !field.value.trim()) continue;
    if (custom.some(item => item.label === field.label && item.value === field.value)) continue;
    if (custom.length >= limit) break;
    custom.push({ label: field.label, value: field.value });
  }
  return custom.length ? { ...next, custom } : next;
}
