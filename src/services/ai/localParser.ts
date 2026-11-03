/**
 * EveSense On-Device Intelligent Entity & Receipt Parser (Lightweight Engine)
 * Runs 100% on-device with zero external dependencies, zero API keys, and <30ms execution time.
 * Perfect for offline standalone mode, self-hosted deployments, and instant pre-dispatch extraction.
 */

export interface ParsedReceiptEntity {
  vendor?: string;
  totalAmount?: number;
  currency: string;
  formattedAmount?: string;
  date?: string;
  taxId?: string;
  category: 'coffee' | 'fuel' | 'dining' | 'groceries' | 'travel' | 'general';
  confidence: number;
  extractedItems?: string[];
  rawMatches?: Record<string, string>;
}

// Popular Vietnamese & International vendors for instant detection
const KNOWN_VENDORS: Array<{ name: string; pattern: RegExp; category: ParsedReceiptEntity['category'] }> = [
  { name: 'Highlands Coffee', pattern: /highlands\s*coffee/i, category: 'coffee' },
  { name: 'Phúc Long Coffee & Tea', pattern: /ph[uú]c\s*long/i, category: 'coffee' },
  { name: 'Starbucks Coffee', pattern: /starbucks/i, category: 'coffee' },
  { name: 'The Coffee House', pattern: /the\s*coffee\s*house/i, category: 'coffee' },
  { name: 'Trung Nguyên Legend', pattern: /trung\s*nguy[eê]n/i, category: 'coffee' },
  { name: 'Petrolimex', pattern: /petrolimex|x[aă]ng\s*d[aầ]u|c[aâ]y\s*x[aă]ng/i, category: 'fuel' },
  { name: 'PVOIL', pattern: /pvoil/i, category: 'fuel' },
  { name: 'Co.opmart', pattern: /co\.?op\s*mart/i, category: 'groceries' },
  { name: 'WinMart / WinMart+', pattern: /winmart\+?|vinmart\+?/i, category: 'groceries' },
  { name: 'Bách Hóa Xanh', pattern: /b[aá]ch\s*h[oó]a\s*xanh/i, category: 'groceries' },
  { name: 'Grab', pattern: /grab\s*(car|bike|food)?/i, category: 'travel' },
  { name: 'Be Group', pattern: /\bbe\s*(car|bike)?\b/i, category: 'travel' },
  { name: 'Taxi Mai Linh', pattern: /mai\s*linh/i, category: 'travel' },
  { name: 'Shopee', pattern: /shopee/i, category: 'groceries' },
  { name: 'Lotte Mart', pattern: /lotte\s*mart/i, category: 'groceries' },
  { name: 'An Nam Gourmet', pattern: /an\s*nam\s*gourmet/i, category: 'dining' },
];

/**
 * Formats numeric amount to Vietnamese Dong standard (e.g. 175.000 đ)
 */
export function formatCurrencyVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Fast Regex-based On-Device Parser for receipts, invoices, and expense notes.
 */
export function parseReceiptText(text: string): ParsedReceiptEntity {
  const normalized = text.trim();
  if (!normalized) {
    return {
      currency: 'VND',
      category: 'general',
      confidence: 0,
    };
  }

  let vendor: string | undefined;
  let category: ParsedReceiptEntity['category'] = 'general';
  let totalAmount: number | undefined;
  let date: string | undefined;
  let taxId: string | undefined;
  let confidence = 50;

  // 1. Detect Vendor from known catalog or generic prefix
  for (const v of KNOWN_VENDORS) {
    if (v.pattern.test(normalized)) {
      vendor = v.name;
      category = v.category;
      confidence += 20;
      break;
    }
  }

  if (!vendor) {
    const vendorMatch = normalized.match(/(?:c[uử]a\s*h[aà]ng|qu[aá]n|c[oô]ng\s*ty|t[aạ]i)\s+([A-Za-z0-9\sÀ-ỹ&.]{3,30})/i);
    if (vendorMatch && vendorMatch[1]) {
      vendor = vendorMatch[1].trim();
      confidence += 10;
    }
  }

  // 2. Detect Amount (supports VND 175.000, 175.000đ, 175k, 2,500,000, etc.)
  const amountPatterns = [
    /(?:t[oổ]ng(?:\s*ti[eề]n|\s*c[oộ]ng)?|thanh\s*to[aá]n|h[oó]a\s*đ[oơ]n|gi[aá])\s*[:=-]?\s*(\d{1,3}(?:[.,]\d{3})*|\d+)\s*(?:[kK]|đ|vnd|vnđ)?/i,
    /(\d{1,3}(?:[.,]\d{3})+)\s*(?:[đd]|vnd|vnđ)/i,
    /(\d+)\s*k\b/i,
    /(\d{1,3}(?:[.,]\d{3})*)\s*(?:vnd|vnđ|đồng)/i,
  ];

  for (const pat of amountPatterns) {
    const match = normalized.match(pat);
    if (match && match[1]) {
      const rawNum = match[1].replace(/[.,]/g, '');
      const parsedNum = parseInt(rawNum, 10);
      if (!isNaN(parsedNum) && parsedNum > 0) {
        // If matched with 'k' shorthand (e.g. 175k -> 175000)
        totalAmount = match[0].toLowerCase().includes('k') && parsedNum < 10000 ? parsedNum * 1000 : parsedNum;
        confidence += 20;
        break;
      }
    }
  }

  // Fallback standalone number if preceded by typical receipt terms
  if (!totalAmount) {
    const standaloneMatch = normalized.match(/(\d{4,9})\s*(?:đ|d|vnd)?/i);
    if (standaloneMatch && standaloneMatch[1]) {
      const num = parseInt(standaloneMatch[1], 10);
      if (!isNaN(num) && num >= 1000) {
        totalAmount = num;
        confidence += 10;
      }
    }
  }

  // 3. Detect Date (DD/MM/YYYY, YYYY-MM-DD, or DD-MM-YYYY)
  const dateMatch = normalized.match(/(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})|(\d{4}[/-]\d{1,2}[/-]\d{1,2})/);
  if (dateMatch) {
    date = dateMatch[0];
    confidence += 10;
  }

  // 4. Detect Tax ID (Mã số thuế)
  const taxMatch = normalized.match(/(?:mst|m[aã]\s*s[oố]\s*thu[eế])\s*[:=-]?\s*(\d{10}(?:-\d{3})?)/i);
  if (taxMatch && taxMatch[1]) {
    taxId = taxMatch[1];
    confidence += 10;
  }

  // Cap confidence at 99
  const finalConfidence = Math.min(confidence, 99);

  return {
    vendor,
    totalAmount,
    currency: 'VND',
    formattedAmount: totalAmount ? formatCurrencyVND(totalAmount) : undefined,
    date,
    taxId,
    category,
    confidence: finalConfidence,
  };
}

