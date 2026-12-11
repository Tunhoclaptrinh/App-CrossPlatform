import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import vi from '@/i18n/locales/vi.json';
import en from '@/i18n/locales/en.json';
import { TemplateDetailsScreen } from '@/screens/TemplateDetails';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
let view: TestRenderer.ReactTestRenderer;
afterEach(async () => {
  if (view) await act(async () => view.unmount());
  await i18n.changeLanguage('vi');
});

async function open(templateId: string) {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <TemplateDetailsScreen
          navigation={{ goBack: jest.fn(), navigate: jest.fn() } as never}
          route={{ params: { templateId } } as never}
        />
      </SafeAreaProvider>,
    );
  });
  return JSON.stringify(view.toJSON());
}

test('footer names only the connection kinds this template ships with', async () => {
  const make = await open('expense');
  expect(make).toContain('Có sẵn quy trình cho Make.com;');
  expect(make).not.toContain('Zapier');
  await act(async () => view.unmount());
  const n8n = await open('split_bill');
  expect(n8n).toContain('Có sẵn quy trình cho n8n;');
  expect(n8n).not.toContain('Có sẵn quy trình cho Make.com');
  await act(async () => view.unmount());
  const device = await open('calendar');
  expect(device).toContain('Chạy ngay trên thiết bị');
  expect(device).not.toContain('Có sẵn quy trình');
  expect(make).not.toEqual(device);
});

test('footer copy exists in English too and the fixed version tile is gone', async () => {
  await i18n.changeLanguage('en');
  const out = await open('calendar');
  expect(out).toContain('Runs on this device');
  expect(out).not.toContain('"v1"');
  for (const locale of [vi, en]) {
    expect(locale.evesense.templateOfficialNoticeProviders).toContain('{{providers}}');
    expect(locale.evesense.templateOfficialNoticeDevice).toBeTruthy();
    expect(locale.evesense.templateOfficialNotice).not.toContain('Zapier');
  }
});
