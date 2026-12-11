import React from 'react';
import { Share } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import {
  bundledWorkflowCatalog,
  fetchWorkflowCatalog,
} from '@/services/evesense/workflows/catalog';
import { blueprintFile } from '@/services/evesense/workflows/blueprints';
import { WorkflowCatalogPanel } from '@/screens/TemplateLibrary/components/WorkflowCatalogPanel/WorkflowCatalogPanel';

jest.mock('@/services/evesense/workflows/catalog', () => ({
  ...jest.requireActual('@/services/evesense/workflows/catalog'),
  fetchWorkflowCatalog: jest.fn(),
}));
const fetchCatalog = jest.mocked(fetchWorkflowCatalog);
let view: TestRenderer.ReactTestRenderer;
const text = () => JSON.stringify(view.toJSON());
async function render(query = '') {
  await act(async () => {
    view = TestRenderer.create(<WorkflowCatalogPanel query={query} />);
  });
  // The panel previews a few entries; these tests read the whole catalogue.
  if (!query) await press('show-all-workflows');
}
async function press(id: string) {
  const button = view.root.findAll(
    node =>
      node.props.testID === id && typeof node.props.onPress === 'function',
  )[0];
  expect(button).toBeDefined();
  await act(async () => {
    await button.props.onPress();
  });
}
beforeEach(async () => {
  useAppStore.setState({
    themeMode: 'light',
    themeStyle: 'default',
    reduceMotion: true,
    connections: [],
  });
  await i18n.changeLanguage('vi');
  fetchCatalog.mockReset();
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
  jest.restoreAllMocks();
});
test('shows setup-required Cloud entries, offline local entry and real setup details without a network request', async () => {
  await render();
  expect(text()).toContain('Danh mục đi kèm app');
  expect(text()).not.toContain('common.all');
  expect(text()).toContain('Cần cấu hình và kiểm chứng');
  expect(fetchCatalog).not.toHaveBeenCalled();
  await press('workflow-details-expense-evidence');
  expect(text()).toContain('Chỉ một ảnh hóa đơn');
  expect(text()).toContain('Cần xem lại và xác nhận');
  expect(text()).not.toContain('Import với 1 click');
});
test('supports searching and provider filters including empty states', async () => {
  await render('MINH CHUNG');
  expect(text()).toContain('Hóa đơn kèm minh chứng');
  const device = view.root.findAll(node =>
    node.props.label === i18n.t('evesense.deviceOnly') && typeof node.props.onPress === 'function')[0];
  expect(device).toBeDefined();
  await act(async () => device!.props.onPress());
  expect(text()).not.toContain('Hóa đơn kèm minh chứng');
});
test('copy hands over the whole workflow file; the guide stays a path', async () => {
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({ action: Share.dismissedAction, activityType: undefined });
  await render();
  await press('copy-workflow-expense-evidence');
  // No clipboard module here, so the content goes to the share sheet.
  const content = (share.mock.calls[0][0] as { message: string }).message;
  expect(content).toBe(blueprintFile('expense-evidence').text);
  expect(Array.isArray(JSON.parse(content).flow)).toBe(true);
  await press('workflow-details-local-journal');
  await press('copy-workflow-guide-local-journal');
  expect(share.mock.calls[1][0].message).toContain('app/docs/eveSense/');
});
test('keeps the previous catalog when a user-initiated Gateway refresh fails', async () => {
  useAppStore.setState({
    connections: [
      {
        id: 'qa',
        name: 'QA Gateway',
        provider: 'gateway',
        webhookUrl: 'https://example.test/v1/tasks/dispatch',
        createdAt: '2026-11-05T00:00:00.000Z',
        updatedAt: '2026-11-05T00:00:00.000Z',
      },
    ],
  });
  await render();
  expect(fetchCatalog).not.toHaveBeenCalled();
  fetchCatalog.mockRejectedValueOnce(new Error('offline'));
  await press('refresh-workflow-catalog');
  expect(text()).toContain('Danh mục trước đó được giữ nguyên');
  expect(text()).toContain('Hóa đơn kèm minh chứng');
  const updated = bundledWorkflowCatalog();
  updated.workflows[0].name.vi = 'Catalog QA updated';
  fetchCatalog.mockResolvedValueOnce(updated);
  await press('refresh-workflow-catalog');
  expect(text()).toContain('Catalog QA updated');
  await press('restore-bundled-catalog');
  expect(text()).not.toContain('Catalog QA updated');
});
