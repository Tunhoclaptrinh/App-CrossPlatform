/** Pure text helpers for the capture chat. */

export const formatVnd = (amount: number) => `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} đ`;

export const parseAmountDigits = (value: string): number | undefined => {
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) : undefined;
};

/**
 * Hides long digit runs (card, account and phone numbers) before sending.
 * Money such as "1.500.000" is left alone because its groups are short.
 */
export const maskSensitive = (text: string) =>
  text.replace(/(?<![\d.,])(?:\d[ -]?){8,18}\d(?![\d.,])/g, run => {
    const digits = run.replace(/\D/g, '');
    return `••••${digits.slice(-3)}`;
  });

export interface SlashCommand {
  command: string;
  templateId: import('@/types/evesense').EveSenseTemplateId;
}

export const SLASH_COMMANDS: SlashCommand[] = [
  { command: '/chi', templateId: 'expense_evidence' },
  { command: '/cat', templateId: 'inventory' },
  { command: '/lich', templateId: 'calendar' },
  { command: '/nhatky', templateId: 'conversation_journal' },
  { command: '/hoso', templateId: 'document_archive' },
  { command: '/suco', templateId: 'field_report' },
];

/** Commands to offer while the composer holds only "/..." text. */
export const matchSlashCommands = (text: string) =>
  /^\/\S*$/.test(text) ? SLASH_COMMANDS.filter(item => item.command.startsWith(text.toLowerCase())) : [];

/** Equal split rounded up to the nearest 1.000 đ, so the payer is never short. */
export const splitAmount = (total: number, people: number) =>
  Math.ceil(total / Math.max(1, people) / 1000) * 1000;

/** A send the user timed or held for Wi-Fi that has not been attempted: waiting, not failing. */
export const plannedSend = (event: {
  status: string;
  nextAttemptAt?: string;
  autoAttempts?: number;
  retryCount?: number;
  payload: { data?: Record<string, unknown> };
}): 'scheduled' | 'wifi' | null => {
  if (event.status !== 'pending' || !event.nextAttemptAt || event.autoAttempts || event.retryCount) return null;
  if (event.payload.data?.scheduledAt) return 'scheduled';
  return event.payload.data?.wifiOnly ? 'wifi' : null;
};

/** The amounts the user records most, newest first among equals. */
export const frequentAmounts = (entries: { fields: { amount?: string } }[], current?: string, limit = 3): string[] => {
  const counts = new Map<string, number>();
  for (const { fields } of entries) {
    if (fields.amount && fields.amount !== current) counts.set(fields.amount, (counts.get(fields.amount) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([amount]) => amount);
};
