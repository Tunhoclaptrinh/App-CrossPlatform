import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { ShieldCheck, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppInput, AppSwitch, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import {
  checkRouterKey,
  clearRouterKey,
  readRouterKey,
  routerKeyHint,
  saveRouterKey,
  type KeyCheck,
} from '@/services/ai/cloudRouter';
import { createStyles } from '../ConfigurationBackupPanel/styles';

/**
 * The GPT-4o mini intake router: on/off, the user's own OpenAI key (kept only
 * in the secure vault, shown by its last 4 characters) and what is sent.
 */
export function CloudRouterPanel() {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const enabled = useAppStore(state => state.cloudRouterEnabled);
  const setEnabled = useAppStore(state => state.setCloudRouterEnabled);
  const ready = useAppStore(state => state.storeHydrationStatus) === 'ready';
  const [hint, setHint] = useState<string>();
  const [draft, setDraft] = useState('');
  const [check, setCheck] = useState<KeyCheck | 'checking'>();
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    readRouterKey().then(key => {
      if (alive.current) setHint(key ? routerKeyHint(key) : undefined);
    });
    return () => {
      alive.current = false;
    };
  }, []);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } finally {
      if (alive.current) setBusy(false);
    }
  };
  const save = () =>
    run(async () => {
      const key = draft.trim();
      if (!key) return;
      await saveRouterKey(key);
      if (!alive.current) return;
      setDraft('');
      setHint(routerKeyHint(key));
      setCheck(undefined);
    });
  const test = () =>
    run(async () => {
      const key = draft.trim() || (await readRouterKey());
      if (!key) return;
      setCheck('checking');
      const result = await checkRouterKey(key);
      if (alive.current) setCheck(result);
    });
  const remove = () =>
    run(async () => {
      await clearRouterKey();
      if (!alive.current) return;
      setHint(undefined);
      setDraft('');
      setCheck(undefined);
    });

  return (
    <View style={styles.body} testID="cloud-router-panel">
      <AppSwitch
        testID="cloud-router-enabled"
        label={t('evesense.cloudRouter.enable')}
        value={enabled}
        onValueChange={setEnabled}
        disabled={!ready}
      />
      <AppText variant="caption" color={theme.textSecondary}>{t('evesense.cloudRouter.enableHint')}</AppText>
      <View style={styles.notice}>
        <ShieldCheck size={16} color={theme.textSecondary} />
        <View style={styles.noticeText}>
          <AppText variant="caption" color={theme.textSecondary}>{t('evesense.cloudRouter.whatSent')}</AppText>
          <AppText variant="caption" color={theme.textSecondary}>{t('evesense.cloudRouter.whenUsed')}</AppText>
          <AppText variant="caption" color={theme.textSecondary}>{t('evesense.cloudRouter.billing')}</AppText>
        </View>
      </View>
      <View style={styles.field}>
        <AppInput
          testID="cloud-router-key"
          variant="filled"
          contrast="high"
          label={t('evesense.cloudRouter.keyLabel')}
          placeholder={hint ?? t('evesense.cloudRouter.keyPlaceholder')}
          value={draft}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          disabled={busy}
          onChangeText={setDraft}
        />
        <AppText testID="cloud-router-key-state" variant="caption" color={theme.textSecondary}>
          {hint ? t('evesense.cloudRouter.keySaved', { hint }) : t('evesense.cloudRouter.noKey')}
        </AppText>
        <AppText variant="caption" color={theme.textSecondary}>{t('evesense.cloudRouter.keyStored')}</AppText>
      </View>
      {draft.trim() ? (
        <AppButton testID="cloud-router-save-key" title={t('evesense.cloudRouter.saveKey')} borderRadius={BorderRadius.pill} disabled={busy} onPress={save} />
      ) : null}
      <AppButton
        testID="cloud-router-check-key"
        title={t('evesense.cloudRouter.checkKey')}
        variant="outline"
        borderRadius={BorderRadius.pill}
        disabled={busy || (!hint && !draft.trim())}
        onPress={test}
      />
      {check ? (
        <AppText testID="cloud-router-check-result" accessibilityLiveRegion="polite" variant="caption" color={check === 'ok' ? theme.text : theme.textSecondary}>
          {check === 'checking' ? t('evesense.cloudRouter.checking') : t(`evesense.cloudRouter.check.${check}`)}
        </AppText>
      ) : null}
      {hint ? (
        <AppButton
          testID="cloud-router-clear-key"
          title={t('evesense.cloudRouter.clearKey')}
          variant="outline"
          borderRadius={BorderRadius.pill}
          style={{ borderColor: theme.errorText }}
          textStyle={{ color: theme.errorText }}
          leftIcon={<Trash2 size={16} color={theme.errorText} />}
          disabled={busy}
          onPress={remove}
        />
      ) : null}
    </View>
  );
}
