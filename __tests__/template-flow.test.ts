import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import en from '@/i18n/locales/en.json';
import vi from '@/i18n/locales/vi.json';

test('every automated template can describe its flow in both languages', () => {
  for (const locale of [vi, en]) {
    const texts = locale.evesense.templates as Record<string, Record<string, string>>;
    for (const template of EVE_SENSE_TEMPLATES.filter(item => item.handler === 'gateway')) {
      expect(texts[template.id].fields).toBeTruthy();
      expect(texts[template.id].check).toBeTruthy();
    }
    expect(Object.keys(locale.evesense.flow)).toEqual(
      expect.arrayContaining(['capture', 'review', 'webhook', 'ai', 'check', 'result', 'calendar', 'save']),
    );
  }
});
