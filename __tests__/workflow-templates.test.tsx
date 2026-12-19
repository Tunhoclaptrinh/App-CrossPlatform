import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { WorkflowTemplates } from '@/screens/TemplateLibrary/components/WorkflowTemplates/WorkflowTemplates';
import type { CustomTemplate } from '@/services/evesense/workflows/customTemplates';

const mockShow = jest.fn();
jest.mock('@/hooks', () => ({
  ...jest.requireActual('@/hooks'),
  useToast: () => ({ show: mockShow }),
}));
const mockList = jest.fn();
const mockAdd = jest.fn();
const mockRemove = jest.fn();
const mockPick = jest.fn();
let mockListener: (() => void) | undefined;
const mockUnsubscribe = jest.fn();
jest.mock('@/services/evesense/workflows/customTemplates', () => ({
  customTemplates: {
    list: () => mockList(),
    add: (raw: string, fallback: string) => mockAdd(raw, fallback),
    remove: (id: string) => mockRemove(id),
    subscribe: (listener: () => void) => {
      mockListener = listener;
      return mockUnsubscribe;
    },
  },
  pickTemplateFile: () => mockPick(),
}));
// Sharing and copying a blueprint have their own tests.
jest.mock('@/screens/EveSenseShared/BlueprintActions', () => ({
  BlueprintActions: (props: object) => {
    const { View } = require('react-native');
    return <View testID="blueprint-actions" {...props} />;
  },
}));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const template = (id: string, overrides: Partial<CustomTemplate> = {}): CustomTemplate => ({
  id,
  name: `Flow ${id}`,
  provider: 'make',
  text: '{"flow":[]}',
  removed: 0,
  createdAt: '2026-12-01T00:00:00Z',
  ...overrides,
});

let view: TestRenderer.ReactTestRenderer;
const render = async () => {
  await act(async () => {
    view = TestRenderer.create(<WorkflowTemplates />);
  });
};
afterEach(() => {
  act(() => view?.unmount());
  jest.clearAllMocks();
  mockListener = undefined;
});
beforeEach(async () => {
  await i18n.changeLanguage('en');
  mockList.mockResolvedValue([]);
});

const find = (testID: string) =>
  view.root.findAll(node => node.props.testID === testID && (node.props.onPress || node.props.onChangeText))[0];
const has = (testID: string) => view.root.findAll(node => node.props.testID === testID).length > 0;
const cards = () =>
  view.root
    .findAll(node => typeof node.props.testID === 'string' && node.props.testID.startsWith('custom-template-') && node.props.style)
    .map(node => node.props.testID)
    .filter((id, index, all) => all.indexOf(id) === index);
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const sheetOpen = () => view.root.findAll(node => node.props.title === t('evesense.workflowTemplates.import') && 'snapPoint' in node.props)[0].props.visible;
const dialog = () => view.root.findAll(node => node.props.title === t('evesense.workflowTemplates.deleteTitle') && node.props.onConfirm)[0];
const press = async (testID: string) => {
  await act(async () => {
    await find(testID).props.onPress();
  });
};
const paste = (text: string) => act(() => find('paste-template-input').props.onChangeText(text));

describe('WorkflowTemplates', () => {
  describe('list', () => {
    it('shows only the import button when nothing is imported', async () => {
      await render();
      expect(has('import-workflow-template')).toBe(true);
      expect(cards()).toEqual([]);
      expect(has('toggle-custom-templates')).toBe(false);
    });

    it('labels each template with its tool and removed secrets', async () => {
      mockList.mockResolvedValue([template('a', { removed: 2 }), template('b', { provider: 'n8n' })]);
      await render();
      expect(cards()).toEqual(['custom-template-a', 'custom-template-b']);
      expect(texts()).toContain(`Make · ${t('evesense.workflowTemplates.mine', { count: 2 })}`);
      expect(texts()).toContain(`n8n · ${t('evesense.workflowTemplates.mine', { count: 0 })}`);
    });

    it('shows two at first and expands on request', async () => {
      mockList.mockResolvedValue(['a', 'b', 'c', 'd'].map(id => template(id)));
      await render();
      expect(cards()).toHaveLength(2);
      expect(find('toggle-custom-templates').props.title).toBe(t('evesense.workflowTemplates.showAll', { count: 4 }));
      await press('toggle-custom-templates');
      expect(cards()).toHaveLength(4);
      expect(find('toggle-custom-templates').props.title).toBe(t('evesense.workflowTemplates.showLess', { count: 4 }));
      await press('toggle-custom-templates');
      expect(cards()).toHaveLength(2);
    });

    it('reloads when the store changes', async () => {
      await render();
      mockList.mockResolvedValue([template('new')]);
      await act(async () => {
        mockListener!();
      });
      expect(cards()).toEqual(['custom-template-new']);
    });

    it('survives a failed load', async () => {
      mockList.mockRejectedValue(new Error('disk'));
      await render();
      expect(cards()).toEqual([]);
    });

    it('stops listening when closed', async () => {
      await render();
      act(() => view.unmount());
      expect(mockUnsubscribe).toHaveBeenCalled();
    });

    it('ignores a load that finishes after closing', async () => {
      let resolve!: (value: CustomTemplate[]) => void;
      mockList.mockReturnValue(new Promise(r => (resolve = r)));
      act(() => {
        view = TestRenderer.create(<WorkflowTemplates />);
      });
      act(() => view.unmount());
      await act(async () => {
        resolve([template('late')]);
      });
      expect(mockList).toHaveBeenCalled();
    });

    describe('file name for sharing', () => {
      const fileOf = async (name: string) => {
        mockList.mockResolvedValue([template('a', { name })]);
        await render();
        const actions = view.root.findAll(node => node.props.testID === 'blueprint-actions' && node.props.source)[0];
        return actions.props.source.file;
      };

      it('uses the template name', async () => {
        expect(await fileOf('Daily expenses')).toBe('Daily expenses.json');
      });

      it('replaces characters that are not allowed in file names', async () => {
        expect(await fileOf('a/b:c*d?')).toBe('a b c d.json');
      });

      it('falls back when nothing is left', async () => {
        expect(await fileOf('///')).toBe('template.json');
      });

      it('keeps names short', async () => {
        expect((await fileOf('x'.repeat(100))).length).toBe(65);
      });
    });
  });

  describe('importing', () => {
    it('opens the sheet', async () => {
      await render();
      expect(sheetOpen()).toBe(false);
      await press('import-workflow-template');
      expect(sheetOpen()).toBe(true);
    });

    it('adds a picked file and closes', async () => {
      mockPick.mockResolvedValue('{"flow":[1]}');
      mockAdd.mockResolvedValue({ removed: 3 });
      await render();
      await press('import-workflow-template');
      await press('pick-template-file');
      expect(mockAdd).toHaveBeenCalledWith('{"flow":[1]}', t('evesense.workflowTemplates.untitled'));
      expect(mockShow).toHaveBeenCalledWith('success', t('evesense.workflowTemplates.saved', { count: 3 }));
      expect(sheetOpen()).toBe(false);
    });

    it('does nothing when the picker is cancelled', async () => {
      mockPick.mockResolvedValue(undefined);
      await render();
      await press('import-workflow-template');
      await press('pick-template-file');
      expect(mockAdd).not.toHaveBeenCalled();
      expect(mockShow).not.toHaveBeenCalled();
      expect(sheetOpen()).toBe(true);
    });

    it('needs pasted text before adding', async () => {
      await render();
      await press('import-workflow-template');
      expect(find('add-pasted-template').props.disabled).toBe(true);
      paste('   ');
      expect(find('add-pasted-template').props.disabled).toBe(true);
      paste('{"nodes":[]}');
      expect(find('add-pasted-template').props.disabled).toBe(false);
    });

    it('adds pasted text and clears it', async () => {
      mockAdd.mockResolvedValue({ removed: 0 });
      await render();
      await press('import-workflow-template');
      paste('{"nodes":[1]}');
      await press('add-pasted-template');
      expect(mockAdd).toHaveBeenCalledWith('{"nodes":[1]}', expect.any(String));
      await press('import-workflow-template');
      expect(find('paste-template-input').props.value).toBe('');
    });

    it('forgets pasted text when the sheet is closed', async () => {
      await render();
      await press('import-workflow-template');
      paste('{"secret":"key"}');
      const sheet = view.root.findAll(node => 'snapPoint' in node.props && node.props.onClose)[0];
      act(() => sheet.props.onClose());
      await press('import-workflow-template');
      expect(find('paste-template-input').props.value).toBe('');
    });

    it('locks the sheet while adding', async () => {
      let finish!: (value: unknown) => void;
      mockAdd.mockReturnValue(new Promise(resolve => (finish = resolve)));
      await render();
      await press('import-workflow-template');
      paste('{"nodes":[1]}');
      let pending!: Promise<void>;
      act(() => {
        pending = find('add-pasted-template').props.onPress();
      });
      expect(find('pick-template-file').props.disabled).toBe(true);
      expect(find('paste-template-input').props.disabled).toBe(true);
      act(() => {
        find('pick-template-file').props.onPress();
      });
      expect(mockPick).not.toHaveBeenCalled();
      await act(async () => {
        finish({ removed: 0 });
        await pending;
      });
    });

    it.each(['templateTooLarge', 'templateLimit', 'templateEmpty', 'makeMissingModule', 'n8nMissingConnections', 'n8nMissingTrigger'])(
      'explains %s',
      async code => {
        mockAdd.mockRejectedValue(new Error(code));
        await render();
        await press('import-workflow-template');
        paste('{}');
        await press('add-pasted-template');
        expect(mockShow).toHaveBeenCalledWith('error', t(`evesense.workflowTemplates.${code}`));
        expect(sheetOpen()).toBe(true);
      },
    );

    it('uses a generic message for unknown errors', async () => {
      mockAdd.mockRejectedValue(new SyntaxError('Unexpected token'));
      await render();
      await press('import-workflow-template');
      paste('{');
      await press('add-pasted-template');
      expect(mockShow).toHaveBeenCalledWith('error', t('evesense.workflowTemplates.invalidTemplate'));
    });

    it('treats a failed file read as invalid', async () => {
      mockPick.mockRejectedValue('nope');
      await render();
      await press('import-workflow-template');
      await press('pick-template-file');
      expect(mockShow).toHaveBeenCalledWith('error', t('evesense.workflowTemplates.invalidTemplate'));
    });
  });

  describe('deleting', () => {
    beforeEach(() => {
      mockList.mockResolvedValue([template('a')]);
    });

    it('asks with the template name', async () => {
      await render();
      expect(dialog().props.visible).toBe(false);
      await press('delete-template-a');
      expect(dialog().props).toMatchObject({ visible: true, message: 'Flow a' });
    });

    it('removes on confirm', async () => {
      mockRemove.mockResolvedValue(undefined);
      await render();
      await press('delete-template-a');
      await act(async () => {
        await dialog().props.onConfirm();
      });
      expect(mockRemove).toHaveBeenCalledWith('a');
      expect(dialog().props.visible).toBe(false);
    });

    it('keeps it on cancel', async () => {
      await render();
      await press('delete-template-a');
      act(() => dialog().props.onCancel());
      expect(mockRemove).not.toHaveBeenCalled();
      expect(dialog().props.visible).toBe(false);
    });

    it('swallows a failed delete', async () => {
      mockRemove.mockRejectedValue(new Error('locked'));
      await render();
      await press('delete-template-a');
      await expect(
        act(async () => {
          await dialog().props.onConfirm();
        }),
      ).resolves.toBeUndefined();
    });

    it('does nothing when confirmed twice', async () => {
      mockRemove.mockResolvedValue(undefined);
      await render();
      await press('delete-template-a');
      const confirm = dialog().props.onConfirm;
      await act(async () => {
        await confirm();
      });
      await act(async () => {
        await dialog().props.onConfirm();
      });
      expect(mockRemove).toHaveBeenCalledTimes(1);
    });
  });
});
