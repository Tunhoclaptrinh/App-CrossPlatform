import type { QuickTask } from '@/types/evesense';

export type DetectedKind = 'transfer' | 'receipt';

export interface PhotoReading {
  kind?: DetectedKind;
  amount?: number;
  code?: string;
}

const plain = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/** What the on-device OCR text of a photo looks like. A hint only: the workflow reads the photo again. */
export function readPhotoText(text: string): PhotoReading {
  const flat = plain(text);
  const kind: DetectedKind | undefined = /ma giao dich|ma gd|chuyen khoan|chuyen tien|giao dich thanh cong/.test(flat)
    ? 'transfer'
    : /hoa don|tong cong|thanh tien|tong tien|phieu thanh toan|receipt|invoice/.test(flat)
    ? 'receipt'
    : undefined;
  // Money is written grouped (3.000.000) or followed by the currency.
  const amounts = [...flat.matchAll(/(\d{1,3}(?:[.,]\d{3})+)|(\d{4,})\s?(?:vnd|d\b)/g)]
    .map(match => Number((match[1] ?? match[2]).replace(/[.,]/g, '')))
    .filter(value => value >= 1000 && value < 1e12);
  const code = /(?:ma giao dich|ma gd)\s*[:#]?\s*([a-z0-9]{5,30})/.exec(flat)?.[1];
  return {
    kind,
    amount: amounts.length ? Math.max(...amounts) : undefined,
    code: code && /\d/.test(code) ? code.toUpperCase() : undefined,
  };
}

const PREFERRED: Record<DetectedKind, string[]> = {
  transfer: ['shared_savings'],
  receipt: ['ai_invoice', 'expense', 'expense_evidence'],
};

/** The installed task made for this kind of photo, if the user has one. */
export function taskFor(kind: DetectedKind | undefined, tasks: readonly QuickTask[]): QuickTask | undefined {
  if (!kind) return undefined;
  for (const templateId of PREFERRED[kind]) {
    const found = tasks.find(task => task.templateId === templateId);
    if (found) return found;
  }
  return undefined;
}
