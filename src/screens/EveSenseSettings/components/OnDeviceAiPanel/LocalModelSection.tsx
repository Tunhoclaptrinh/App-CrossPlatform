import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppBadge,
  AppButton,
  AppProgressBar,
  AppSwitch,
  AppText,
  ConfirmDialog,
} from '@/components';
import { useThemeMode } from '@/hooks';
import { modelFitsDevice } from '@/services/ai/onDevice/compatibility';
import type { DeviceAiSnapshot } from '@/services/ai/onDevice/compatibility';
import {
  findInstalledModel,
  generateLocalReply,
  localModelInstaller,
  releaseLocalModel,
  replyLanguage,
} from '@/services/ai/onDevice/localModel';
import type { InstalledModel } from '@/services/ai/onDevice/localModel';
import { MODEL_PACKAGES } from '@/services/ai/onDevice/modelPackages';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { createStyles } from './styles';

const MIB = 1024 ** 2;

export interface LocalModelSectionProps {
  snapshot: DeviceAiSnapshot;
  /** Reports whether a verified model file is present (for the runtime line). */
  onInstalledChange?: (installed: boolean) => void;
}

/**
 * Install, test and remove an on-device model. Downloads only after explicit
 * consent, show size/source/licence first, verify SHA-256 and can be cancelled.
 */
export function LocalModelSection({ snapshot, onInstalledChange }: LocalModelSectionProps) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const [installed, setInstalled] = useState<InstalledModel>();
  const [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState<{ id: string; fraction: number }>();
  const [message, setMessage] = useState('');
  const [testing, setTesting] = useState(false);
  const [reply, setReply] = useState<string>();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const abort = useRef<AbortController | undefined>(undefined);
  const alive = useRef(true);

  const reload = useCallback(async () => {
    const found = await findInstalledModel();
    if (!alive.current) return;
    setInstalled(found);
    onInstalledChange?.(found !== undefined);
  }, [onInstalledChange]);

  useEffect(() => {
    alive.current = true;
    reload();
    return () => {
      alive.current = false;
      abort.current?.abort();
    };
  }, [reload]);

  const install = async (id: string) => {
    const controller = new AbortController();
    abort.current = controller;
    setMessage('');
    setProgress({ id, fraction: 0 });
    try {
      await localModelInstaller.install(id, {
        consent,
        signal: controller.signal,
        onProgress: fraction => alive.current && setProgress({ id, fraction }),
      });
      if (alive.current) setMessage(t('evesense.localAi.installed'));
      await reload();
    } catch (error) {
      const code = error instanceof Error ? error.message : 'modelDownloadFailed';
      if (alive.current) setMessage(t(`evesense.localAi.errors.${code}`, t('evesense.localAi.errors.modelDownloadFailed')));
    } finally {
      abort.current = undefined;
      if (alive.current) setProgress(undefined);
    }
  };

  const tryReply = async () => {
    setTesting(true);
    setReply(undefined);
    const started = Date.now();
    // Ask in the model's own language so an English-only model is tested fairly.
    const lng = installed ? replyLanguage(installed.model) : undefined;
    const answer = await generateLocalReply(t('evesense.localAi.testPrompt', { lng }));
    if (!alive.current) return;
    setTesting(false);
    setReply(
      answer
        ? t('evesense.localAi.testResult', { reply: answer.text, seconds: ((Date.now() - started) / 1000).toFixed(1) })
        : t('evesense.localAi.testFailed'),
    );
  };

  const remove = async () => {
    setConfirmRemove(false);
    if (!installed) return;
    await releaseLocalModel();
    try {
      await localModelInstaller.remove(installed.model.id);
      setMessage(t('evesense.localAi.removed'));
      setReply(undefined);
    } catch {
      setMessage(t('evesense.localAi.errors.modelBusy'));
    }
    await reload();
  };

  // Judge the shown measurement as of when it was taken (it can sit on screen for
  // minutes); the installer itself re-measures fresh before and after downloading.
  const fitting = MODEL_PACKAGES.filter(model =>
    modelFitsDevice(snapshot, model.profileId, snapshot.measuredAt),
  );
  const languages = (codes: readonly string[]) =>
    codes.map(code => t(`evesense.localAi.language.${code}`, code)).join(', ');

  return (
    <View style={styles.model} testID="local-model-section">
      <AppText style={styles.modelTitle}>{t('evesense.localAi.modelsTitle')}</AppText>
      {installed ? (
        <>
          <View style={styles.modelRow}>
            <View style={styles.modelText}>
              <AppText style={styles.modelName}>{installed.model.name}</AppText>
              <AppText style={styles.text}>{t('evesense.localAi.installedHint')}</AppText>
            </View>
            <AppBadge label={t('evesense.localAi.installedBadge')} variant="success" size="sm" shape="pill" />
          </View>
          <View style={styles.links}>
            <TextLinkButton
              testID="test-local-model"
              title={t('evesense.localAi.test')}
              loading={testing}
              disabled={testing}
              onPress={tryReply}
            />
            <TextLinkButton
              testID="remove-local-model"
              title={t('evesense.localAi.remove')}
              disabled={testing}
              onPress={() => setConfirmRemove(true)}
            />
          </View>
          {reply && (
            <AppText testID="local-model-reply" accessibilityLiveRegion="polite" style={styles.text}>
              {reply}
            </AppText>
          )}
        </>
      ) : (
        <>
          {MODEL_PACKAGES.map(model => {
            const fits = fitting.includes(model);
            const busy = progress?.id === model.id;
            return (
              <View key={model.id} style={styles.modelRow}>
                <View style={styles.modelText}>
                  <AppText style={styles.modelName}>{model.name}</AppText>
                  <AppText style={styles.text}>
                    {t('evesense.localAi.modelMeta', {
                      size: Math.round(model.bytes / MIB),
                      languages: languages(model.languages),
                      license: model.license,
                    })}
                  </AppText>
                  {!fits && <AppText style={styles.text}>{t('evesense.localAi.modelTooBig')}</AppText>}
                </View>
                {fits && (
                  <AppButton
                    testID={`install-local-model-${model.id}`}
                    title={busy ? `${Math.round((progress?.fraction ?? 0) * 100)}%` : t('evesense.localAi.download')}
                    variant="tonal"
                    size="sm"
                    disabled={!consent || progress !== undefined}
                    onPress={() => install(model.id)}
                  />
                )}
              </View>
            );
          })}
          {fitting.length > 0 && (
            <AppSwitch
              testID="local-model-consent"
              label={t('evesense.localAi.consent')}
              value={consent}
              disabled={progress !== undefined}
              onValueChange={setConsent}
            />
          )}
          {progress && (
            <>
              <AppProgressBar progress={progress.fraction} />
              <AppButton
                testID="cancel-local-model"
                title={t('common.cancel')}
                variant="outline"
                size="sm"
                onPress={() => abort.current?.abort()}
              />
            </>
          )}
        </>
      )}
      {message !== '' && (
        <AppText accessibilityLiveRegion="polite" style={styles.text} testID="local-model-message">
          {message}
        </AppText>
      )}
      <ConfirmDialog
        visible={confirmRemove}
        title={t('evesense.localAi.removeTitle')}
        message={t('evesense.localAi.removeMessage')}
        confirmText={t('evesense.localAi.remove')}
        cancelText={t('common.cancel')}
        destructive
        onConfirm={remove}
        onCancel={() => setConfirmRemove(false)}
      />
    </View>
  );
}
