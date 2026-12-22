import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import vi from '@/i18n/locales/vi.json';
import en from '@/i18n/locales/en.json';
import { BUILTIN_EXTENSIONS } from '@/extensions';
import { TemplateDetailsScreen } from '@/screens/TemplateDetails';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
let view: TestRenderer.ReactTestRenderer;
afterEach(async () => {
  if (view) {
    await act(async () => {
      view.unmount();
    });
  }
  await act(async () => {
    await i18n.changeLanguage('vi');
  });
});

test('every module listed under Advanced has its own copy in both languages', () => {
  for (const locale of [vi, en]) {
    const copy = locale.evesense.advanced.module as Record<
      string,
      { name: string; description: string }
    >;
    for (const ext of BUILTIN_EXTENSIONS) {
      expect(copy[ext.id]?.name).toBeTruthy();
      expect(copy[ext.id]?.description).toBeTruthy();
    }
  }
});

test('template detail labels required and optional inputs in the app language', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <TemplateDetailsScreen
          navigation={{ goBack: jest.fn(), navigate: jest.fn() } as never}
          route={{ params: { templateId: 'expense' } } as never}
        />
      </SafeAreaProvider>,
    );
  });
  const text = JSON.stringify(view.toJSON());
  expect(text).toContain('Required');
  expect(text).toContain('Optional');
  expect(text).not.toContain('Bắt buộc');
});
