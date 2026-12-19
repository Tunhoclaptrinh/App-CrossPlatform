import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { LocalModelSection } from '@/screens/EveSenseSettings/components/OnDeviceAiPanel/LocalModelSection';
import { MODEL_PACKAGES } from '@/services/ai/onDevice/modelPackages';
import type { DeviceAiSnapshot } from '@/services/ai/onDevice/compatibility';

const mockFits = jest.fn();
jest.mock('@/services/ai/onDevice/compatibility', () => ({
  ...jest.requireActual('@/services/ai/onDevice/compatibility'),
  modelFitsDevice: (...args: unknown[]) => mockFits(...args),
}));
const mockFind = jest.fn();
const mockInstall = jest.fn();
const mockRemove = jest.fn();
const mockReply = jest.fn();
const mockRelease = jest.fn(async () => undefined);
jest.mock('@/services/ai/onDevice/localModel', () => ({
  findInstalledModel: () => mockFind(),
  generateLocalReply: (prompt: string) => mockReply(prompt),
  releaseLocalModel: () => mockRelease(),
  replyLanguage: (model: { languages: string[] }) => (model.languages.includes('vi') ? 'vi' : 'en'),
  localModelInstaller: {
    install: (...args: unknown[]) => mockInstall(...args),
    remove: (id: string) => mockRemove(id),
  },
}));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const [SMALL, BIG] = MODEL_PACKAGES;
const SNAPSHOT: DeviceAiSnapshot = { platform: 'android', deviceName: 'Pixel', measuredAt: 1_000 };

let view: TestRenderer.ReactTestRenderer;
const onInstalledChange = jest.fn();
const render = async () => {
  await act(async () => {
    view = TestRenderer.create(<LocalModelSection snapshot={SNAPSHOT} onInstalledChange={onInstalledChange} />);
  });
};
afterEach(() => {
  act(() => view?.unmount());
  jest.clearAllMocks();
});
beforeEach(async () => {
  await i18n.changeLanguage('en');
  mockFind.mockResolvedValue(undefined);
  mockFits.mockImplementation((_snapshot: unknown, profileId: string) => profileId === SMALL.profileId);
});

const find = (testID: string) => view.root.findAll(node => node.props.testID === testID && (node.props.onPress || node.props.onValueChange))[0];
const has = (testID: string) => view.root.findAll(node => node.props.testID === testID).length > 0;
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const message = () => view.root.findAll(node => node.props.testID === 'local-model-message' && typeof node.props.children === 'string')[0]?.props.children;
const consent = () => act(() => find('local-model-consent').props.onValueChange(true));
const dialog = () => view.root.findAll(node => node.props.title === t('evesense.localAi.removeTitle') && node.props.onConfirm)[0];

describe('LocalModelSection', () => {
  describe('nothing installed', () => {
    it('lists every model with its size, languages and licence', async () => {
      await render();
      expect(texts()).toEqual(expect.arrayContaining([SMALL.name, BIG.name]));
      expect(texts()).toContain(
        t('evesense.localAi.modelMeta', { size: Math.round(SMALL.bytes / 1024 ** 2), languages: 'English', license: 'Apache-2.0' }),
      );
      expect(texts()).toContain(
        t('evesense.localAi.modelMeta', { size: Math.round(BIG.bytes / 1024 ** 2), languages: 'Vietnamese, English', license: 'Apache-2.0' }),
      );
      expect(onInstalledChange).toHaveBeenCalledWith(false);
    });

    it('judges fit against the time the measurement was taken', async () => {
      await render();
      expect(mockFits).toHaveBeenCalledWith(SNAPSHOT, SMALL.profileId, SNAPSHOT.measuredAt);
    });

    it('offers download only for models that fit', async () => {
      await render();
      expect(has(`install-local-model-${SMALL.id}`)).toBe(true);
      expect(has(`install-local-model-${BIG.id}`)).toBe(false);
      expect(texts()).toContain(t('evesense.localAi.modelTooBig'));
    });

    it('hides consent when nothing fits', async () => {
      mockFits.mockReturnValue(false);
      await render();
      expect(has('local-model-consent')).toBe(false);
    });

    it('keeps download off until the user consents', async () => {
      await render();
      expect(find(`install-local-model-${SMALL.id}`).props.disabled).toBe(true);
      consent();
      expect(find(`install-local-model-${SMALL.id}`).props.disabled).toBe(false);
    });
  });

  describe('installing', () => {
    it('downloads with consent, shows progress and finishes', async () => {
      let report!: (fraction: number) => void;
      let finish!: () => void;
      mockInstall.mockImplementation((_id, options: { onProgress: (f: number) => void }) => {
        report = options.onProgress;
        return new Promise<void>(resolve => (finish = resolve));
      });
      await render();
      consent();
      let pending!: Promise<void>;
      act(() => {
        pending = find(`install-local-model-${SMALL.id}`).props.onPress();
      });
      expect(mockInstall).toHaveBeenCalledWith(SMALL.id, expect.objectContaining({ consent: true, signal: expect.any(Object) }));
      expect(find(`install-local-model-${SMALL.id}`).props.title).toBe('0%');
      expect(find('local-model-consent').props.disabled).toBe(true);
      act(() => report(0.42));
      expect(find(`install-local-model-${SMALL.id}`).props.title).toBe('42%');

      mockFind.mockResolvedValue({ model: SMALL, path: '/models/small.gguf' });
      await act(async () => {
        finish();
        await pending;
      });
      expect(message()).toBe(t('evesense.localAi.installed'));
      expect(has('cancel-local-model')).toBe(false);
      expect(texts()).toContain(t('evesense.localAi.installedHint'));
      expect(onInstalledChange).toHaveBeenLastCalledWith(true);
    });

    it('can be cancelled', async () => {
      let signal!: AbortSignal;
      mockInstall.mockImplementation((_id, options: { signal: AbortSignal }) => {
        signal = options.signal;
        return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('modelCancelled'))));
      });
      await render();
      consent();
      let pending!: Promise<void>;
      act(() => {
        pending = find(`install-local-model-${SMALL.id}`).props.onPress();
      });
      await act(async () => {
        find('cancel-local-model').props.onPress();
        await pending;
      });
      expect(signal.aborted).toBe(true);
      expect(message()).toBe(t('evesense.localAi.errors.modelCancelled'));
      expect(has('cancel-local-model')).toBe(false);
    });

    it.each(['modelCorrupt', 'consentRequired', 'modelIncompatible', 'modelBusy'])('explains a %s error', async code => {
      mockInstall.mockRejectedValue(new Error(code));
      await render();
      consent();
      await act(async () => {
        await find(`install-local-model-${SMALL.id}`).props.onPress();
      });
      expect(message()).toBe(t(`evesense.localAi.errors.${code}`));
    });

    it('falls back to a generic download error', async () => {
      mockInstall.mockRejectedValue(new Error('ENOTFOUND'));
      await render();
      consent();
      await act(async () => {
        await find(`install-local-model-${SMALL.id}`).props.onPress();
      });
      expect(message()).toBe(t('evesense.localAi.errors.modelDownloadFailed'));
    });

    it('handles a thrown non-error', async () => {
      mockInstall.mockRejectedValue('boom');
      await render();
      consent();
      await act(async () => {
        await find(`install-local-model-${SMALL.id}`).props.onPress();
      });
      expect(message()).toBe(t('evesense.localAi.errors.modelDownloadFailed'));
    });

    it('stops the download when the screen closes', async () => {
      let signal!: AbortSignal;
      mockInstall.mockImplementation((_id, options: { signal: AbortSignal }) => {
        signal = options.signal;
        return new Promise(() => undefined);
      });
      await render();
      consent();
      act(() => {
        find(`install-local-model-${SMALL.id}`).props.onPress();
      });
      act(() => view.unmount());
      expect(signal.aborted).toBe(true);
    });
  });

  describe('installed', () => {
    beforeEach(() => {
      mockFind.mockResolvedValue({ model: BIG, path: '/models/big.gguf' });
    });

    it('shows the model with an installed badge', async () => {
      await render();
      expect(texts()).toContain(BIG.name);
      expect(texts()).toContain(t('evesense.localAi.installedBadge'));
      expect(has(`install-local-model-${SMALL.id}`)).toBe(false);
    });

    it('tests a reply in the model language and shows the time', async () => {
      const now = jest.spyOn(Date, 'now').mockReturnValueOnce(10_000).mockReturnValue(12_340);
      mockReply.mockResolvedValue({ text: 'Xin chào' });
      await render();
      await act(async () => {
        await find('test-local-model').props.onPress();
      });
      expect(mockReply).toHaveBeenCalledWith(t('evesense.localAi.testPrompt', { lng: 'vi' }));
      expect(texts()).toContain(t('evesense.localAi.testResult', { reply: 'Xin chào', seconds: '2.3' }));
      now.mockRestore();
    });

    it('locks the buttons while testing', async () => {
      let answer!: (value: unknown) => void;
      mockReply.mockReturnValue(new Promise(resolve => (answer = resolve)));
      await render();
      let pending!: Promise<void>;
      act(() => {
        pending = find('test-local-model').props.onPress();
      });
      expect(find('test-local-model').props).toMatchObject({ loading: true, disabled: true });
      expect(find('remove-local-model').props.disabled).toBe(true);
      await act(async () => {
        answer(undefined);
        await pending;
      });
      expect(find('test-local-model').props.disabled).toBe(false);
    });

    it('says when the model gave no reply', async () => {
      mockReply.mockResolvedValue(undefined);
      await render();
      await act(async () => {
        await find('test-local-model').props.onPress();
      });
      expect(texts()).toContain(t('evesense.localAi.testFailed'));
    });

    it('asks before removing', async () => {
      await render();
      expect(dialog().props.visible).toBe(false);
      act(() => find('remove-local-model').props.onPress());
      expect(dialog().props.visible).toBe(true);
      act(() => dialog().props.onCancel());
      expect(dialog().props.visible).toBe(false);
      expect(mockRemove).not.toHaveBeenCalled();
    });

    it('frees memory, deletes the file and goes back to the list', async () => {
      mockRemove.mockImplementation(async () => {
        mockFind.mockResolvedValue(undefined);
      });
      await render();
      act(() => find('remove-local-model').props.onPress());
      await act(async () => {
        await dialog().props.onConfirm();
      });
      expect(mockRelease).toHaveBeenCalled();
      expect(mockRemove).toHaveBeenCalledWith(BIG.id);
      expect(message()).toBe(t('evesense.localAi.removed'));
      expect(has(`install-local-model-${SMALL.id}`)).toBe(true);
      expect(onInstalledChange).toHaveBeenLastCalledWith(false);
    });

    it('clears an old test reply after removing', async () => {
      mockReply.mockResolvedValue({ text: 'hi' });
      mockRemove.mockResolvedValue(undefined);
      await render();
      await act(async () => {
        await find('test-local-model').props.onPress();
      });
      act(() => find('remove-local-model').props.onPress());
      await act(async () => {
        await dialog().props.onConfirm();
      });
      expect(has('local-model-reply')).toBe(false);
    });

    it('says the model is busy when it cannot be deleted', async () => {
      mockRemove.mockRejectedValue(new Error('EBUSY'));
      await render();
      act(() => find('remove-local-model').props.onPress());
      await act(async () => {
        await dialog().props.onConfirm();
      });
      expect(message()).toBe(t('evesense.localAi.errors.modelBusy'));
      expect(texts()).toContain(BIG.name);
    });
  });

  it('confirming with nothing installed does nothing', async () => {
    await render();
    await act(async () => {
      await dialog().props.onConfirm();
    });
    expect(mockRelease).not.toHaveBeenCalled();
  });

  it('ignores a late lookup after closing', async () => {
    let resolve!: (value: unknown) => void;
    mockFind.mockReturnValue(new Promise(r => (resolve = r)));
    act(() => {
      view = TestRenderer.create(<LocalModelSection snapshot={SNAPSHOT} onInstalledChange={onInstalledChange} />);
    });
    act(() => view.unmount());
    await act(async () => {
      resolve({ model: SMALL, path: '/x' });
    });
    expect(onInstalledChange).not.toHaveBeenCalled();
  });
});
