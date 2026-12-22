import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { Info, RotateCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBadge, AppCard, AppText } from '@/components';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { useThemeMode } from '@/hooks';
import { assessLocalAi, GIB } from '@/services/ai/onDevice/compatibility';
import type { DeviceAiSnapshot } from '@/services/ai/onDevice/compatibility';
import { readDeviceAiSnapshot } from '@/services/ai/onDevice/deviceProbe';
import { readNativeRuntimeSnapshot } from '@/services/ai/onDevice/runtimeProbe';
import type { NativeRuntimeSnapshot } from '@/services/ai/onDevice/runtimeProbe';
import { LocalModelSection } from './LocalModelSection';
import { createStyles } from './styles';

export function OnDeviceAiPanel() {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const [snapshot, setSnapshot] = useState<DeviceAiSnapshot>();
  const [runtime, setRuntime] = useState<NativeRuntimeSnapshot>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [details, setDetails] = useState(false);
  const [hasModel, setHasModel] = useState(false);
  const sequence = useRef(0);
  const alive = useRef(false);
  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    setLoading(true);
    setFailed(false);
    try {
      const [next, nativeRuntime] = await Promise.all([
        readDeviceAiSnapshot(),
        readNativeRuntimeSnapshot(),
      ]);
      if (alive.current && request === sequence.current) {
        setSnapshot(next);
        setRuntime(nativeRuntime);
      }
    } catch {
      if (alive.current && request === sequence.current) {
        setSnapshot(undefined);
        setRuntime(undefined);
        setFailed(true);
      }
    } finally {
      if (alive.current && request === sequence.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    alive.current = true;
    refresh();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      alive.current = false;
      subscription.remove();
    };
  }, [refresh]);
  const assessment = snapshot
    ? assessLocalAi(
        snapshot,
        i18n.resolvedLanguage ?? i18n.language,
        Date.now(),
        runtime?.status ?? 'unavailable',
      )
    : undefined;
  const format = (bytes: number | undefined) =>
    bytes === undefined
      ? t('evesense.localAi.unknown')
      : `${(bytes / GIB).toFixed(2)} GiB`;

  return (
    <View style={styles.section} testID="on-device-ai-panel">
      <AppCard surface="theme" gap="md">
        <AppBadge label={t('evesense.localAi.builtin')} variant="info" />
        <AppText style={styles.text}>
          {t('evesense.localAi.description')}
        </AppText>
        {loading ? (
          <View style={styles.heading}>
            <ActivityIndicator color={theme.primary} />
            <AppText accessibilityLiveRegion="polite">
              {t('evesense.localAi.checking')}
            </AppText>
          </View>
        ) : (
          <>
            {failed && (
              <AppText accessibilityRole="alert">
                {t('evesense.localAi.probeFailed')}
              </AppText>
            )}
            {snapshot && (
              // Three compact figures instead of one long sentence; the full
              // sentence stays as the accessibility label.
              <View
                testID="device-ai-memory"
                accessible
                accessibilityLabel={t('evesense.localAi.measurements', {
                  total: format(snapshot.totalMemoryBytes),
                  available: format(snapshot.availableMemoryBytes),
                  disk: format(snapshot.freeDiskBytes),
                })}
                style={styles.stats}
              >
                {([
                  ['statTotal', snapshot.totalMemoryBytes],
                  ['statAvailable', snapshot.availableMemoryBytes],
                  ['statDisk', snapshot.freeDiskBytes],
                ] as const).map(([key, bytes]) => (
                  <View key={key} style={styles.stat}>
                    <AppText style={styles.statValue}>{format(bytes)}</AppText>
                    <AppText style={styles.statLabel} numberOfLines={1}>
                      {t(`evesense.localAi.${key}`)}
                    </AppText>
                  </View>
                ))}
              </View>
            )}
            {assessment && (
              <View style={styles.callout}>
                <Info size={16} color={theme.textSecondary} />
                <View style={styles.modelText}>
                  <AppText style={styles.modelName}>
                    {t(
                      assessment.hardwareEligible
                        ? 'evesense.localAi.hardwareEligible'
                        : 'evesense.localAi.hardwareBlocked',
                    )}
                  </AppText>
                  {assessment.reasons.map(reason => (
                    <AppText key={reason} style={styles.text}>
                      {t(`evesense.localAi.reasons.${reason}`)}
                    </AppText>
                  ))}
                </View>
              </View>
            )}
            <AppText testID="local-ai-runtime-status" style={styles.text}>
              {t(
                runtime?.status !== 'ready'
                  ? 'evesense.localAi.runtimeUnavailable'
                  : hasModel
                  ? 'evesense.localAi.runtimeLinkedWithModel'
                  : 'evesense.localAi.runtimeLinked',
                { version: runtime?.version },
              )}
            </AppText>
            {snapshot && runtime?.status === 'ready' && (
              <LocalModelSection snapshot={snapshot} onInstalledChange={setHasModel} />
            )}
          </>
        )}
        <View style={styles.links}>
          <TextLinkButton
            title={t('evesense.localAi.recheck')}
            testID="recheck-local-ai"
            icon={RotateCw}
            disabled={loading}
            onPress={refresh}
          />
          <TextLinkButton
            title={t('evesense.localAi.details')}
            testID="local-ai-details"
            onPress={() => setDetails(value => !value)}
          />
        </View>
        {details && (
          <View style={styles.warning}>
            {assessment?.suggestedModel && (
              <>
                <AppText variant="subtitle">
                  {assessment.suggestedModel.name}
                </AppText>
                <AppText style={styles.text}>
                  {t('evesense.localAi.requirements', {
                    total: format(
                      assessment.suggestedModel.minimumTotalMemoryBytes,
                    ),
                    available: format(
                      assessment.suggestedModel.minimumAvailableMemoryBytes,
                    ),
                    disk: format(
                      assessment.suggestedModel.minimumFreeDiskBytes,
                    ),
                  })}
                </AppText>
              </>
            )}
            <AppText style={styles.text}>
              {t('evesense.localAi.policy')}
            </AppText>
            <AppText style={styles.text}>
              {t('evesense.localAi.textOnly')}
            </AppText>
            <AppText style={styles.text}>{t('evesense.localAi.privacy')}</AppText>
          </View>
        )}
      </AppCard>
    </View>
  );
}
