import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppBottomSheet, AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { sendHitlChoice } from '@/services/evesense';
import type { HitlChoiceResult, HitlRecord } from '@/services/evesense';
import { haptics } from '@/utils/haptics';
import { createHitlStyles } from './styles';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';

export interface HitlSheetProps {
  record: HitlRecord | null;
  /** Live request right after sending: show the countdown (SRS FR-HTL-03/04). */
  countdown?: boolean;
  onClose: () => void;
}

/**
 * Human-in-the-loop confirmation (SRS §7.4): the workflow's title, summary and
 * options; Cancel is always there; the app never chooses on the user's behalf.
 * When the countdown ends the request stays in "Chờ xác nhận" to answer later.
 */
export const HitlSheet: React.FC<HitlSheetProps> = ({
  record,
  countdown = false,
  onClose,
}) => {
  const { t } = useTranslation();
  const solid = useSolidSheetStyle();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createHitlStyles(theme), [theme]);
  const connections = useAppStore(state => state.connections);
  const [sending, setSending] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<HitlChoiceResult | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  // A fixed deadline per opened request, so the first render never reads "0 s left".
  const deadline = useMemo(
    () =>
      record && countdown
        ? Date.now() + record.request.timeoutSeconds * 1000
        : 0,
    [record, countdown],
  );
  const remaining = deadline
    ? Math.max(0, Math.ceil((deadline - now) / 1000))
    : 0;

  useEffect(() => {
    setOutcome(null);
    setSending(null);
    setNow(Date.now());
  }, [record]);

  useEffect(() => {
    if (!deadline || outcome || sending) return;
    if (remaining <= 0) {
      onClose();
      return;
    }
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [deadline, remaining, outcome, sending, onClose]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  if (!record) return null;

  const choose = async (optionId: string) => {
    setSending(optionId);
    const result = await sendHitlChoice(record, optionId, connections);
    setSending(null);
    setOutcome(result);
    if (result === 'sent') {
      haptics.success();
      closeTimer.current = setTimeout(onClose, 1200);
    } else {
      haptics.warning();
    }
  };

  return (
    <AppBottomSheet
      style={solid}
      visible={record !== null}
      onClose={onClose}
      title={record.request.title}
      subtitle={record.taskName}
    >
      <View style={styles.body} testID="hitl-sheet">
        {record.request.summary.map(item => (
          <View key={item.label} style={styles.summaryRow}>
            <AppText style={styles.summaryLabel}>{item.label}</AppText>
            <AppText style={styles.summaryValue}>{item.value}</AppText>
          </View>
        ))}
        <View style={styles.options}>
          {record.request.options.map(option => (
            <AppButton
              key={option.id}
              testID={`hitl-option-${option.id}`}
              title={option.label}
              variant="tonal"
              borderRadius={BorderRadius.pill}
              loading={sending === option.id}
              disabled={
                sending !== null || outcome === 'sent' || outcome === 'expired'
              }
              onPress={() => choose(option.id)}
            />
          ))}
        </View>
        {outcome && (
          <AppText
            accessibilityLiveRegion="polite"
            style={styles.status}
            testID="hitl-outcome"
          >
            {t(`evesense.hitl.outcome.${outcome}`)}
          </AppText>
        )}
        {countdown && !outcome && remaining > 0 && (
          <AppText style={styles.countdown}>
            {t('evesense.hitl.countdown', { seconds: remaining })}
          </AppText>
        )}
        <AppButton
          testID="hitl-cancel"
          title={t('common.cancel')}
          variant="outline"
          borderRadius={BorderRadius.pill}
          disabled={sending !== null}
          onPress={onClose}
        />
      </View>
    </AppBottomSheet>
  );
};
