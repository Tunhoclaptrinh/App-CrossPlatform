import type { AutomationConnection, QuickTask } from '@/types/evesense';
import type { CapturedFile } from '@/services/evesense/fileAttachments';
import { PRACTICAL_TEMPLATE_IDS } from '@/constants/practicalTemplates';
import i18n from '@/i18n';
import type { CaptureDraft } from '@/screens/EveSenseHome/types';
import {
  appendDictation,
  appendLine,
  MAX_COMPOSER_LENGTH,
  maskDraft,
  sharedNotice,
  sharedTextTrimmed,
  TILE_TEMPLATES,
  withAnswer,
  buildCaptureDraft,
  canSendCapture,
  clockTime,
  deliverySummary,
  needsAiDestination,
  newCaptureKey,
  unusableDestination,
  type SendBlockers,
} from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/sendState';

const connection = (extra: Partial<AutomationConnection> = {}): AutomationConnection => ({
  id: 'c1',
  name: 'Server',
  provider: 'n8n',
  webhookUrl: 'https://example.com/hook',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});
const task = (extra: Partial<QuickTask> = {}): QuickTask => ({
  id: 't1',
  name: 'Invoice',
  templateId: 'ai_invoice',
  templateVersion: 1,
  pinned: false,
  reviewBeforeRun: false,
  includeNote: true,
  feedbackEnabled: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('clockTime', () => {
  it.each([
    [0, '0:00'],
    [999, '0:00'],
    [5_000, '0:05'],
    [65_000, '1:05'],
    [600_000, '10:00'],
    [3_599_000, '59:59'],
  ])('shows %d ms as %s', (ms, text) => {
    expect(clockTime(ms)).toBe(text);
  });
});

describe('newCaptureKey', () => {
  it('starts with capture- and differs each time', () => {
    const keys = new Set(Array.from({ length: 50 }, newCaptureKey));
    expect(keys.size).toBe(50);
    keys.forEach(key => expect(key).toMatch(/^capture-[a-z0-9]+-[a-z0-9]{1,5}$/));
  });
});

describe('needsAiDestination', () => {
  it('is true for the invoice reader and shared savings', () => {
    expect(needsAiDestination('ai_invoice')).toBe(true);
    expect(needsAiDestination('shared_savings')).toBe(true);
  });

  it('is true for every practical AI template', () => {
    PRACTICAL_TEMPLATE_IDS.forEach(id => expect(needsAiDestination(id)).toBe(true));
  });

  it('is false for plain templates or none', () => {
    expect(needsAiDestination('expense')).toBe(false);
    expect(needsAiDestination(undefined)).toBe(false);
  });
});

describe('unusableDestination', () => {
  it('rejects nothing, the phone and a blank webhook', () => {
    expect(unusableDestination(undefined)).toBe(true);
    expect(unusableDestination(connection({ provider: 'device' }))).toBe(true);
    expect(unusableDestination(connection({ webhookUrl: '   ' }))).toBe(true);
  });

  it('accepts a server with an address', () => {
    expect(unusableDestination(connection())).toBe(false);
  });
});

describe('deliverySummary', () => {
  const savedText = 'Saved on this phone: add a server to get an answer.';
  const local = { type: 'success' as const, message: 'Saved on phone\nJournal full', delivery: 'local' as const };
  const summary = (extra: Partial<Parameters<typeof deliverySummary>[0]> = {}) =>
    deliverySummary({
      feedback: local,
      selectedTask: task(),
      connections: [],
      savedWithoutDestinationText: savedText,
      ...extra,
    });

  it('explains an AI capture that could only be saved on the phone, keeping later lines', () => {
    const result = summary();
    expect(result).toMatchObject({ completed: true, savedOnDevice: true, savedWithoutDestination: true, status: 'local' });
    expect(result.message).toBe(`${savedText}\nJournal full`);
  });

  it('keeps the message when the task has a working connection', () => {
    const result = summary({ selectedTask: task({ connectionId: 'c1' }), connections: [connection()] });
    expect(result.savedWithoutDestination).toBe(false);
    expect(result.message).toBe(local.message);
  });

  it('prefers the bound connection over the task connection', () => {
    const result = summary({
      selectedTask: task({ connectionId: 'c1' }),
      connections: [connection()],
      boundConnection: connection({ id: 'phone', provider: 'device' }),
    });
    expect(result.savedWithoutDestination).toBe(true);
  });

  it('keeps the message for templates that need no AI', () => {
    expect(summary({ selectedTask: task({ templateId: 'expense' }) }).message).toBe(local.message);
    expect(summary({ selectedTask: null }).savedWithoutDestination).toBe(false);
  });

  it('reports the processing state of a remote send', () => {
    const result = summary({
      feedback: { type: 'success', message: 'Sent', delivery: 'remote', processingState: 'review_required' },
    });
    expect(result).toMatchObject({ completed: true, savedOnDevice: false, status: 'review_required', message: 'Sent' });
  });

  it('falls back to done without a processing state', () => {
    expect(summary({ feedback: { type: 'success', message: 'Sent', delivery: 'remote' } }).status).toBe('done');
  });

  it('is not complete while idle or after an error', () => {
    expect(summary({ feedback: { type: 'idle', message: '' } }).completed).toBe(false);
    const failed = summary({ feedback: { type: 'error', message: 'Failed', delivery: 'local' } });
    expect(failed).toMatchObject({ completed: false, savedOnDevice: false, message: 'Failed' });
  });
});

describe('buildCaptureDraft', () => {
  const image = { uri: 'file://a.jpg', base64: 'AAAA', mimeType: 'image/jpeg' as const };
  const base = { note: 'Lunch 50k', attachmentReady: true, history: [], fields: {} };

  it('keeps the note, conversation and files', () => {
    const files = [{ id: 'f', name: 'a.pdf', uri: 'file://a.pdf' }] as unknown as CapturedFile[];
    const conversation = [{ role: 'user', text: 'hi' }] as never;
    expect(buildCaptureDraft({ ...base, files, conversation })).toMatchObject({ note: 'Lunch 50k', files, conversation });
  });

  it('adds the photo only once it is ready', () => {
    expect(buildCaptureDraft({ ...base, attachment: image })).toMatchObject({ imageBase64: 'AAAA', imageMimeType: 'image/jpeg' });
    const pending = buildCaptureDraft({ ...base, attachment: image, attachmentReady: false });
    expect(pending.imageBase64).toBeUndefined();
    expect(pending.imageMimeType).toBeUndefined();
  });

  it('adds earlier turns only when there are some', () => {
    expect('history' in buildCaptureDraft(base)).toBe(false);
    const history = [{ role: 'user', content: 'before' }] as never;
    expect(buildCaptureDraft({ ...base, history }).history).toBe(history);
  });

  it('drops empty field values and the field set when nothing is left', () => {
    expect('fields' in buildCaptureDraft({ ...base, fields: { amount: '', vendor: '' } })).toBe(false);
    expect(buildCaptureDraft({ ...base, fields: { amount: '50000', vendor: '' } }).fields).toEqual({ amount: '50000' });
  });
});

describe('canSendCapture', () => {
  const ready: SendBlockers = {
    busy: false,
    closeConfirmation: false,
    photoVisible: false,
    editing: false,
    deleting: false,
    hasContent: true,
    typingCommand: false,
    imageError: false,
    attachmentPending: false,
    attachmentEditor: false,
    picking: false,
    audioBusy: false,
    missingInput: false,
    invalidField: false,
    driveArchiveOffline: false,
  };

  it('sends when there is content and nothing is in the way', () => {
    expect(canSendCapture(ready)).toBe(true);
  });

  it('needs content', () => {
    expect(canSendCapture({ ...ready, hasContent: false })).toBe(false);
  });

  it.each(
    (Object.keys(ready) as (keyof SendBlockers)[]).filter(key => key !== 'hasContent'),
  )('is held back by %s', key => {
    expect(canSendCapture({ ...ready, [key]: true })).toBe(false);
  });
});

describe('composer text', () => {
  it('adds a block on a new line, trimming what was there', () => {
    expect(appendLine('', 'Receipt')).toBe('Receipt');
    expect(appendLine('Lunch  ', 'Receipt')).toBe('Lunch\nReceipt');
    expect(appendLine('   ', 'Receipt')).toBe('Receipt');
    expect(appendLine('Lunch', '')).toBe('Lunch');
  });

  it('follows earlier words with dictation', () => {
    expect(appendDictation('', 'hello')).toBe('hello');
    expect(appendDictation('Lunch', 'fifty thousand')).toBe('Lunch fifty thousand');
    expect(appendDictation('Lunch', '')).toBe('Lunch');
  });

  it('never holds more than the limit', () => {
    const long = 'x'.repeat(MAX_COMPOSER_LENGTH);
    expect(appendLine(long, 'more')).toHaveLength(MAX_COMPOSER_LENGTH);
    expect(appendDictation(long, 'more')).toHaveLength(MAX_COMPOSER_LENGTH);
  });

  it('knows when shared text will be cut', () => {
    expect(sharedTextTrimmed('', 'x'.repeat(MAX_COMPOSER_LENGTH))).toBe(false);
    expect(sharedTextTrimmed('', 'x'.repeat(MAX_COMPOSER_LENGTH + 1))).toBe(true);
    // The joining new line counts once there is text.
    expect(sharedTextTrimmed('ab', 'x'.repeat(MAX_COMPOSER_LENGTH - 3))).toBe(false);
    expect(sharedTextTrimmed('ab', 'x'.repeat(MAX_COMPOSER_LENGTH - 2))).toBe(true);
    expect(sharedTextTrimmed('   ', 'x'.repeat(MAX_COMPOSER_LENGTH))).toBe(false);
  });
});

describe('maskDraft', () => {
  const card = '4111 1111 1111 1234';
  const draft: CaptureDraft = {
    note: `Paid with ${card}`,
    conversation: [{ id: 'm', role: 'user', text: `card ${card}`, timestamp: '2026-01-01T00:00:00.000Z' }],
    fields: {
      amount: '50000',
      vendor: `Shop 0912345678`,
      location: 'Street 1',
      custom: [{ label: 'Account 123456789012', value: '987654321098' }],
      workflow: [{ key: 'acct', label: 'Account', kind: 'text', value: '111122223333' }],
    },
  };

  it('hides long numbers everywhere they are written', () => {
    const masked = maskDraft(draft);
    expect(masked.note).toBe('Paid with ••••234');
    expect(masked.conversation?.[0].text).toBe('card ••••234');
    expect(masked.fields?.vendor).toBe('Shop ••••678');
    expect(masked.fields?.custom).toEqual([{ label: 'Account ••••012', value: '••••098' }]);
    expect(masked.fields?.workflow?.[0].value).toBe('••••333');
  });

  it('keeps short numbers such as amounts', () => {
    const masked = maskDraft(draft);
    expect(masked.fields?.amount).toBe('50000');
    expect(masked.fields?.location).toBe('Street 1');
  });

  it('leaves the original draft untouched', () => {
    maskDraft(draft);
    expect(draft.note).toContain(card);
  });

  it('handles a draft without fields or conversation', () => {
    expect(maskDraft({ note: 'hi' })).toEqual({ note: 'hi', conversation: undefined, fields: undefined });
  });

  it('drops empty vendor and location rather than masking them', () => {
    const masked = maskDraft({ note: '', fields: { amount: '1' } });
    expect(masked.fields).toMatchObject({ amount: '1', vendor: undefined, location: undefined });
  });
});

describe('withAnswer', () => {
  const message = { id: 'a', text: 'Yes, 50k', timestamp: '2026-01-01T00:00:00.000Z' };

  it('adds the answer to the note and the conversation as the user', () => {
    const result = withAnswer({ note: 'Lunch', conversation: [] }, 'Lunch', 'Yes, 50k', message);
    expect(result.note).toBe('Lunch\nYes, 50k');
    expect(result.conversation).toEqual([{ ...message, role: 'user' }]);
  });

  it('works without an earlier note or conversation', () => {
    const result = withAnswer({ note: '' }, '', 'Yes', message);
    expect(result.note).toBe('Yes');
    expect(result.conversation).toHaveLength(1);
  });

  it('stops requiring empty form fields so the AI can fill them', () => {
    const result = withAnswer(
      {
        note: '',
        fields: {
          workflow: [
            { key: 'a', label: 'A', kind: 'text', value: '', required: true },
            { key: 'b', label: 'B', kind: 'text', value: 'set', required: true },
          ],
        },
      },
      '',
      'Yes',
      message,
    );
    expect(result.fields?.workflow?.map(field => field.required)).toEqual([false, true]);
  });

  it('keeps no field set when there was none', () => {
    expect(withAnswer({ note: '' }, '', 'Yes', message).fields).toBeUndefined();
  });
});

describe('sharedNotice', () => {
  const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
  beforeAll(async () => {
    await i18n.changeLanguage('en');
  });

  it('confirms content was added', () => {
    expect(sharedNotice([], false, t)).toBe('Shared content added to the draft. Review it before sending.');
  });

  it('adds a word about shortened text', () => {
    expect(sharedNotice([], true, t)).toBe(
      'Shared content added to the draft. Review it before sending. The text was too long and has been shortened.',
    );
  });

  it('names a single skipped file', () => {
    expect(sharedNotice(['unreadable'], false, t)).toBe('1 file was not added: the file could not be read.');
  });

  it('counts every skipped file but names each reason once', () => {
    expect(sharedNotice(['tooMany', 'tooMany', 'photoLimit'], false, t)).toBe(
      '3 files were not added: at most 3 files, one photo per capture.',
    );
  });

  it('reports skipped files and shortened text together', () => {
    expect(sharedNotice(['tooLarge'], true, t)).toBe(
      '1 file was not added: file too large. The text was too long and has been shortened.',
    );
  });

  it('has a translation for every reason in both languages', async () => {
    for (const language of ['en', 'vi']) {
      await i18n.changeLanguage(language);
      ['photoLimit', 'unsupported', 'tooLarge', 'tooMany', 'unreadable'].forEach(reason =>
        expect(i18n.exists(`evesense.chat.shared.reasons.${reason}`)).toBe(true),
      );
    }
    await i18n.changeLanguage('en');
  });
});

describe('TILE_TEMPLATES', () => {
  it('starts the matching capture from each typing tile', () => {
    expect(TILE_TEMPLATES).toEqual({ stash: 'inventory', schedule: 'calendar', report: 'field_report' });
  });
});
