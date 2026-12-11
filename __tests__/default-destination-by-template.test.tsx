import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { QuickTaskEditorScreen } from '@/screens/QuickTaskEditor/QuickTaskEditorScreen';
import {
  connectionForTemplate,
  webhookProviderFor,
} from '@/screens/QuickTaskEditor/destinationByTemplate';
import type { AutomationConnection } from '@/types/evesense';

let mockProviders: string[] = [];
jest.mock('@/screens/TemplateDetails/TemplateDetailsScreen', () => ({
  templateProviders: () => mockProviders,
}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  usePreventRemove: jest.fn(),
}));

const N8N_URL = 'https://automation.example.com/webhook/abc';
const MAKE_URL = 'https://hook.eu1.make.com/abc';
const conn = (id: string, provider: string) =>
  ({ id, name: id, provider, webhookUrl: N8N_URL }) as AutomationConnection;

describe('webhookProviderFor', () => {
  test('n8n-only template gives n8n, even for a Make-looking host', () => {
    expect(webhookProviderFor(['n8n'], N8N_URL)).toBe('n8n');
    expect(webhookProviderFor(['n8n'], MAKE_URL)).toBe('n8n');
  });
  test('Make-only template gives make', () => {
    expect(webhookProviderFor(['Make.com'], N8N_URL)).toBe('make');
  });
  test('both or unknown: Make host gives make, else ask', () => {
    expect(webhookProviderFor(['Make.com', 'n8n'], MAKE_URL)).toBe('make');
    expect(webhookProviderFor([], MAKE_URL)).toBe('make');
    expect(webhookProviderFor(['Make.com', 'n8n'], N8N_URL)).toBeUndefined();
    expect(webhookProviderFor([], N8N_URL)).toBeUndefined();
  });
});

describe('connectionForTemplate', () => {
  test('prefers a connection of the template kind', () => {
    const list = [conn('m', 'make'), conn('n', 'n8n')];
    expect(connectionForTemplate(['n8n'], list)?.id).toBe('n');
  });
  test('n8n template without an n8n connection stays empty, not Make', () => {
    expect(connectionForTemplate(['n8n'], [conn('m', 'make')])).toBeUndefined();
  });
});

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
let view: TestRenderer.ReactTestRenderer;
const find = (testID: string) =>
  view.root.findAll(node => node.props.testID === testID);
const press = (testID: string) =>
  find(testID).find(node => typeof node.props.onPress === 'function')!;

const mount = async () => {
  await i18n.changeLanguage('vi');
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <QuickTaskEditorScreen
          navigation={
            {
              goBack: jest.fn(),
              navigate: jest.fn(),
              dispatch: jest.fn(),
              popTo: jest.fn(),
              addListener: jest.fn(() => jest.fn()),
            } as never
          }
          route={{ params: { templateId: 'expense' } } as never}
        />
      </SafeAreaProvider>,
    );
  });
};
const paste = async (url: string) => {
  const input = find('quick-task-webhook').find(
    node => typeof node.props.onChangeText === 'function',
  )!;
  await act(async () => input.props.onChangeText(url));
  await act(async () => {
    await press('save-quick-task').props.onPress();
  });
};

beforeEach(() => {
  useAppStore.setState({
    quickTasks: [],
    connections: [],
    storeHydrationStatus: 'ready',
  });
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
});

test('n8n template + pasted webhook creates an n8n connection', async () => {
  mockProviders = ['n8n'];
  await mount();
  await paste(N8N_URL);
  expect(useAppStore.getState().connections.map(c => c.provider)).toEqual(['n8n']);
});

test('Make-only template creates a Make connection', async () => {
  mockProviders = ['Make.com'];
  await mount();
  await paste(N8N_URL);
  expect(useAppStore.getState().connections.map(c => c.provider)).toEqual(['make']);
});

test('Make host on a template for both creates a Make connection', async () => {
  mockProviders = ['Make.com', 'n8n'];
  await mount();
  await paste(MAKE_URL);
  expect(useAppStore.getState().connections.map(c => c.provider)).toEqual(['make']);
});

test('unclear template and host asks, then uses the choice', async () => {
  mockProviders = ['Make.com', 'n8n'];
  await mount();
  await paste(N8N_URL);
  expect(useAppStore.getState().connections).toHaveLength(0);
  expect(find('webhook-provider-ask').length).toBeGreaterThan(0);
  await act(async () => {
    await press('webhook-provider-n8n').props.onPress();
  });
  expect(useAppStore.getState().connections.map(c => c.provider)).toEqual(['n8n']);
});
