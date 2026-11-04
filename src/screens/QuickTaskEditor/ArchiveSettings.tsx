import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  AppCard,
  AppDivider,
  AppSelect,
  AppSwitch,
  AppText,
} from '@/components';
import type { EvidenceArchiveSettings } from '@/types/evesense';

export function ArchiveSettings({
  value,
  disabled,
  onChange,
}: {
  value: EvidenceArchiveSettings;
  disabled: boolean;
  onChange: (value: EvidenceArchiveSettings) => void;
}) {
  const { t } = useTranslation();
  const update = (patch: Partial<EvidenceArchiveSettings>) =>
    onChange({ ...value, ...patch });
  return (
    <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
      <AppText variant="subtitle">
        {t('evesense.archive.settingsTitle')}
      </AppText>
      <AppSwitch
        testID="archive-enabled"
        label={t('evesense.archive.enable')}
        accessibilityLabel={t('evesense.archive.enable')}
        sublabel={t('evesense.archive.enableHint')}
        value={value.enabled}
        disabled={disabled}
        onValueChange={enabled => update({ enabled })}
      />
      {value.enabled && (
        <>
          <AppDivider />
          <AppSelect<EvidenceArchiveSettings['destination']>
            label={t('evesense.archive.destination')}
            value={value.destination}
            disabled={disabled}
            options={(['local', 'drive', 'both'] as const).map(destination => ({
              value: destination,
              label: t(`evesense.archive.destinations.${destination}`),
            }))}
            onSelect={destination => update({ destination })}
          />
          <AppSwitch
            testID="archive-conversation"
            label={t('evesense.archive.keepConversation')}
            accessibilityLabel={t('evesense.archive.keepConversation')}
            sublabel={t('evesense.archive.conversationHint')}
            value={value.includeConversation}
            disabled={disabled}
            onValueChange={includeConversation =>
              update({ includeConversation })
            }
          />
          <AppSwitch
            testID="archive-images"
            label={t('evesense.archive.keepImages')}
            accessibilityLabel={t('evesense.archive.keepImages')}
            sublabel={t(
              value.policyId === 'expense-evidence-v1'
                ? 'evesense.archive.required.photo'
                : 'evesense.archive.imagesHint',
            )}
            value={value.includeImages}
            disabled={disabled || value.policyId === 'expense-evidence-v1'}
            onValueChange={includeImages => update({ includeImages })}
          />
          <AppText variant="caption">{t('evesense.archive.localHint')}</AppText>
          {value.destination !== 'local' && (
            <AppText variant="caption">
              {t('evesense.archive.cloudHint', { policy: value.policyId })}
            </AppText>
          )}
        </>
      )}
    </AppCard>
  );
}
