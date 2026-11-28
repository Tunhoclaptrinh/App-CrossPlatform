import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { Cpu } from 'lucide-react-native';
import { Palette } from '@/constants';
import { useTranslation } from 'react-i18next';
import { AppBadge, AppButton, AppCard, AppText,
  CupertinoIconTile,
} from '@/components';
import { useThemeMode } from '@/hooks';
import { assessLocalAi, GIB } from '@/services/ai/onDevice/compatibility';
import type { DeviceAiSnapshot } from '@/services/ai/onDevice/compatibility';
import { readDeviceAiSnapshot } from '@/services/ai/onDevice/deviceProbe';
import { readNativeRuntimeSnapshot } from '@/services/ai/onDevice/runtimeProbe';
import type { NativeRuntimeSnapshot } from '@/services/ai/onDevice/runtimeProbe';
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
      <View style={styles.heading}>
        <CupertinoIconTile icon={Cpu} baseColor={Palette.cyan[600]} size="sm" />
        <AppText style={styles.title}>{t('evesense.localAi.title')}</AppText>
      </View>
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
              <AppText testID="device-ai-memory" style={styles.text}>
                {t('evesense.localAi.measurements', {
                  total: format(snapshot.totalMemoryBytes),
                  available: format(snapshot.availableMemoryBytes),
                  disk: format(snapshot.freeDiskBytes),
                })}
              </AppText>
            )}
            {assessment && (
              <View style={styles.warning}>
                <AppText variant="subtitle">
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
            )}
            <AppText testID="local-ai-runtime-status" style={styles.text}>
              {t(
                runtime?.status === 'ready'
                  ? 'evesense.localAi.runtimeLinked'
                  : 'evesense.localAi.runtimeUnavailable',
                { version: runtime?.version },
              )}
            </AppText>
          </>
        )}
        <View style={styles.actions}>
          <AppButton
            title={t('evesense.localAi.recheck')}
            testID="recheck-local-ai"
            variant="tonal"
            disabled={loading}
            onPress={refresh}
          />
          <AppButton
            title={t('evesense.localAi.details')}
            testID="local-ai-details"
            variant="outline"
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
          </View>
        )}
        <AppText style={styles.text}>{t('evesense.localAi.privacy')}</AppText>
      </AppCard>
    </View>
  );
}
