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
