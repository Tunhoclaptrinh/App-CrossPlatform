import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { FillValuesSheet } from '@/screens/EveSenseShared/FillValuesSheet';
import { BlueprintActions } from '@/screens/EveSenseShared/BlueprintActions';
import type { BlueprintSource } from '@/services/evesense/workflows/blueprints';

const mockShow = jest.fn();
jest.mock('@/hooks', () => ({
  ...jest.requireActual('@/hooks'),
  useToast: () => ({ show: (...args: unknown[]) => mockShow(...args) }),
}));
const mockFile = jest.fn();
const mockCopy = jest.fn();
const mockSave = jest.fn();
jest.mock('@/services/evesense/workflows/blueprints', () => ({
  blueprintFile: (id: string) => mockFile(id),
  copyWorkflow: (source: unknown) => mockCopy(source),
  saveWorkflow: (source: unknown) => mockSave(source),
}));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const SOURCE: BlueprintSource = {
  file: 'flow.json',
  text: '{"key":"DAN_KHOA_VAO_DAY","hook":"DAN_WEBHOOK_VAO_DAY","other":"DAN_KHOA_VAO_DAY_2"}',
};
const PLAIN: BlueprintSource = { file: 'plain.json', text: '{"flow":[]}' };

let view: TestRenderer.ReactTestRenderer | undefined;
beforeAll(async () => {
  await i18n.changeLanguage('en');
});
beforeEach(() => {
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', globalContrast: 'normal', reduceMotion: true, hapticsEnabled: false } as never);
  mockCopy.mockResolvedValue('done');
  mockSave.mockResolvedValue('done');
  mockFile.mockReturnValue(undefined);
});
afterEach(() => {
  act(() => view?.unmount());
  view = undefined;
  jest.clearAllMocks();
});

const all = (testID: string) => view!.root.findAll(node => node.props.testID === testID && (node.props.onPress || node.props.onChangeText));
const find = (testID: string) => all(testID)[0];
const has = (testID: string) => view!.root.findAll(node => node.props.testID === testID).length > 0;
const texts = () => view!.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const type = (testID: string, value: string) => act(() => {
  find(testID).props.onChangeText(value);
});
const press = async (testID: string) => {
  await act(async () => {
    await find(testID).props.onPress();
  });
};

describe('FillValuesSheet', () => {
  const onCopy = jest.fn(async (_filled: BlueprintSource) => undefined);
  const onSave = jest.fn(async (_filled: BlueprintSource) => undefined);
  const onClose = jest.fn();
  const names = ['DAN_KHOA_VAO_DAY', 'DAN_WEBHOOK_VAO_DAY', 'DAN_KHOA_VAO_DAY_2'];
  const render = (props: Partial<React.ComponentProps<typeof FillValuesSheet>> = {}) => {
    act(() => {
      view = TestRenderer.create(
        <FillValuesSheet names={names} source={SOURCE} onCopy={onCopy} onSave={onSave} onClose={onClose} {...props} />,
      );
    });
  };
  const sheet = () => view!.root.findAll(node => node.props.title === t('evesense.workflowTemplates.fill') && node.props.onClose)[0];

  it('opens a full-height sheet titled "Fill in keys" with the hint', () => {
    render();
    expect(sheet().props).toMatchObject({ visible: true, snapPoint: 'full' });
    expect(texts()).toContain(t('evesense.workflowTemplates.fillHint'));
  });

  it('renders one secure input per placeholder', () => {
    render();
    for (const name of names) {
      const input = find(`fill-${name}`);
      expect(input.props).toMatchObject({ secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false, value: '' });
    }
  });

  it('labels known placeholders with their translated field name', () => {
    render();
    expect(find('fill-DAN_KHOA_VAO_DAY').props.label).toBe('API key');
    expect(find('fill-DAN_WEBHOOK_VAO_DAY').props.label).toBe('Webhook address');
  });

  it('adds the number of a numbered placeholder after its name', () => {
    render();
    expect(find('fill-DAN_KHOA_VAO_DAY_2').props.label).toBe('API key 2');
  });

  it('falls back to the raw placeholder for unknown names, numbering it once', () => {
    render({ names: ['DAN_SOMETHING_NEW', 'DAN_SOMETHING_NEW_3'] });
    expect(find('fill-DAN_SOMETHING_NEW').props.label).toBe('DAN_SOMETHING_NEW');
    expect(find('fill-DAN_SOMETHING_NEW_3').props.label).toBe('DAN_SOMETHING_NEW 3');
  });

  it('keeps both actions disabled until a value is typed', () => {
    render();
    expect(find('copy-filled-template').props.disabled).toBe(true);
    expect(find('save-filled-template').props.disabled).toBe(true);
  });

  it('treats whitespace-only input as empty', () => {
    render();
    type('fill-DAN_KHOA_VAO_DAY', '   ');
    expect(find('fill-DAN_KHOA_VAO_DAY').props.value).toBe('   ');
    expect(find('copy-filled-template').props.disabled).toBe(true);
  });

  it('enables both actions once any field has a value', () => {
    render();
    type('fill-DAN_WEBHOOK_VAO_DAY', 'https://hook.example/1');
    expect(find('copy-filled-template').props.disabled).toBe(false);
    expect(find('save-filled-template').props.disabled).toBe(false);
  });

  it('disables the actions again when the value is cleared', () => {
    render();
    type('fill-DAN_KHOA_VAO_DAY', 'k');
    type('fill-DAN_KHOA_VAO_DAY', '');
    expect(find('copy-filled-template').props.disabled).toBe(true);
  });

  it('copies the filled text, leaving empty placeholders, then closes', async () => {
    render();
    type('fill-DAN_KHOA_VAO_DAY', '  sk-secret  ');
    await press('copy-filled-template');
    expect(onCopy).toHaveBeenCalledWith({
      file: 'flow.json',
      text: '{"key":"sk-secret","hook":"DAN_WEBHOOK_VAO_DAY","other":"DAN_KHOA_VAO_DAY_2"}',
    });
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('saves every filled value into the file and closes', async () => {
    render();
    type('fill-DAN_KHOA_VAO_DAY', 'a');
    type('fill-DAN_WEBHOOK_VAO_DAY', 'b');
    type('fill-DAN_KHOA_VAO_DAY_2', 'c');
    await press('save-filled-template');
    expect(onSave).toHaveBeenCalledWith({ file: 'flow.json', text: '{"key":"a","hook":"b","other":"c"}' });
    expect(onCopy).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('escapes quotes and backslashes so the JSON stays valid', async () => {
    render();
    type('fill-DAN_KHOA_VAO_DAY', 'a"b\\c');
    await press('copy-filled-template');
    const filled = onCopy.mock.calls[0][0];
    expect(JSON.parse(filled.text).key).toBe('a"b\\c');
  });

  it('waits for the action before closing', async () => {
    let finish: () => void = () => undefined;
    onCopy.mockImplementationOnce(() => new Promise<undefined>(resolve => {
      finish = () => resolve(undefined);
    }));
    render();
    type('fill-DAN_KHOA_VAO_DAY', 'a');
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = find('copy-filled-template').props.onPress();
    });
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => {
      finish();
      await pending;
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes from the sheet itself', () => {
    render();
    act(() => {
      sheet().props.onClose();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('BlueprintActions', () => {
  const render = (props: Partial<React.ComponentProps<typeof BlueprintActions>> = {}) => {
    act(() => {
      view = TestRenderer.create(<BlueprintActions id="wf" provider="n8n" {...props} />);
    });
  };

  it('renders nothing when the id has no bundled file and no source is given', () => {
    render();
    expect(mockFile).toHaveBeenCalledWith('wf');
    expect(view!.toJSON()).toBeNull();
  });

  it('uses the bundled file for the id', async () => {
    mockFile.mockReturnValue(PLAIN);
    render();
    expect(find('copy-workflow-wf').props.title).toBe(t('evesense.workflowCatalog.copyJson'));
    expect(find('save-workflow-wf').props.title).toBe(t('evesense.workflowCatalog.saveFile'));
    await press('copy-workflow-wf');
    expect(mockCopy).toHaveBeenCalledWith(PLAIN);
  });

  it('prefers a given source over the bundled file', async () => {
    mockFile.mockReturnValue(PLAIN);
    render({ source: SOURCE });
    await press('save-workflow-wf');
    expect(mockSave).toHaveBeenCalledWith(SOURCE);
  });

  it('hides "Fill in keys" when the file has no placeholders', () => {
    render({ source: PLAIN });
    expect(has('fill-workflow-wf')).toBe(false);
  });

  it('offers "Fill in keys" when the file has placeholders', () => {
    render({ source: SOURCE });
    expect(find('fill-workflow-wf').props.title).toBe(t('evesense.workflowTemplates.fill'));
    expect(has('copy-filled-template')).toBe(false);
  });

  it('tells n8n users to paste on the canvas after copying', async () => {
    render({ source: PLAIN });
    await press('copy-workflow-wf');
    expect(mockShow).toHaveBeenCalledWith('success', t('evesense.workflowCatalog.copiedN8n'));
  });

  it('tells Make users to save a file after copying', async () => {
    render({ source: PLAIN, provider: 'make' });
    await press('copy-workflow-wf');
    expect(mockShow).toHaveBeenCalledWith('success', t('evesense.workflowCatalog.copiedMake'));
  });

  it('shows an error when copying fails', async () => {
    mockCopy.mockResolvedValue('failed');
    render({ source: PLAIN });
    await press('copy-workflow-wf');
    expect(mockShow).toHaveBeenCalledWith('error', t('evesense.workflowCatalog.shareFailed'));
  });

  it('stays quiet when copying fell back to the share sheet', async () => {
    mockCopy.mockResolvedValue('shared');
    render({ source: PLAIN });
    await press('copy-workflow-wf');
    expect(mockShow).not.toHaveBeenCalled();
  });

  it('names the saved file', async () => {
    render({ source: PLAIN });
    await press('save-workflow-wf');
    expect(mockShow).toHaveBeenCalledWith('success', t('evesense.workflowCatalog.saved', { file: 'plain.json' }));
    expect(mockShow.mock.calls[0][1]).toContain('plain.json');
  });

  it('shows an error when saving fails', async () => {
    mockSave.mockResolvedValue('failed');
    render({ source: PLAIN });
    await press('save-workflow-wf');
    expect(mockShow).toHaveBeenCalledWith('error', t('evesense.workflowCatalog.saveFailed'));
  });

  it('stays quiet when saving went to the share sheet', async () => {
    mockSave.mockResolvedValue('shared');
    render({ source: PLAIN });
    await press('save-workflow-wf');
    expect(mockShow).not.toHaveBeenCalled();
  });

  it('opens the fill sheet with the placeholders in order of appearance', () => {
    render({ source: SOURCE });
    act(() => {
      find('fill-workflow-wf').props.onPress();
    });
    expect(has('copy-filled-template')).toBe(true);
    const inputs = view!.root.findAll(node => typeof node.props.testID === 'string' && node.props.testID.startsWith('fill-DAN') && node.props.onChangeText);
    expect([...new Set(inputs.map(node => node.props.testID))]).toEqual([
      'fill-DAN_KHOA_VAO_DAY',
      'fill-DAN_WEBHOOK_VAO_DAY',
      'fill-DAN_KHOA_VAO_DAY_2',
    ]);
  });

  it('copies the filled copy, toasts, and closes the sheet', async () => {
    render({ source: SOURCE });
    act(() => {
      find('fill-workflow-wf').props.onPress();
    });
    type('fill-DAN_WEBHOOK_VAO_DAY', 'https://hook.example/1');
    await press('copy-filled-template');
    expect(mockCopy).toHaveBeenCalledWith({
      file: 'flow.json',
      text: '{"key":"DAN_KHOA_VAO_DAY","hook":"https://hook.example/1","other":"DAN_KHOA_VAO_DAY_2"}',
    });
    expect(mockShow).toHaveBeenCalledWith('success', t('evesense.workflowCatalog.copiedN8n'));
    expect(has('copy-filled-template')).toBe(false);
  });

  it('saves the filled copy under the original file name', async () => {
    render({ source: SOURCE, provider: 'make' });
    act(() => {
      find('fill-workflow-wf').props.onPress();
    });
    type('fill-DAN_KHOA_VAO_DAY', 'key');
    await press('save-filled-template');
    expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ file: 'flow.json' }));
    expect(mockSave.mock.calls[0][0].text).toContain('"key":"key"');
    expect(mockShow).toHaveBeenCalledWith('success', t('evesense.workflowCatalog.saved', { file: 'flow.json' }));
    expect(has('save-filled-template')).toBe(false);
  });

  it('forgets typed values once the sheet is closed and reopened', () => {
    render({ source: SOURCE });
    act(() => {
      find('fill-workflow-wf').props.onPress();
    });
    type('fill-DAN_KHOA_VAO_DAY', 'secret');
    const sheet = view!.root.findAll(node => node.props.title === t('evesense.workflowTemplates.fill') && node.props.onClose && node.props.snapPoint)[0];
    act(() => {
      sheet.props.onClose();
    });
    expect(has('copy-filled-template')).toBe(false);
    act(() => {
      find('fill-workflow-wf').props.onPress();
    });
    expect(find('fill-DAN_KHOA_VAO_DAY').props.value).toBe('');
  });
});
