import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  FolderArchive,
  Image as ImageIcon,
  MessageSquare,
} from 'lucide-react-native';
import { AppListGroup, AppSelect } from '@/components';
import { useThemeMode } from '@/hooks';
import { SectionLabel } from '@/screens/EveSenseShared';
import type { EvidenceArchiveSettings } from '@/types/evesense';
import { createStyles } from './styles';
import { SwitchRow } from './SwitchRow';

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
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const update = (patch: Partial<EvidenceArchiveSettings>) =>
    onChange({ ...value, ...patch });
  // Where files go and what that needs, said once under the group.
  const notes = value.enabled
    ? [
        t('evesense.archive.localHint'),
        value.destination !== 'local' ? t('evesense.archive.cloudHint') : '',
      ]
        .filter(Boolean)
        .join('\n')
    : undefined;
  return (
    <>
      <SectionLabel>{t('evesense.archive.settingsTitle')}</SectionLabel>
      <AppListGroup surface="theme" style={styles.group} footer={notes}>
        <SwitchRow
          testID="archive-enabled"
          icon={FolderArchive}
          title={t('evesense.archive.enable')}
          subtitle={t('evesense.archive.enableHint')}
          value={value.enabled}
          disabled={disabled}
          onValueChange={enabled => update({ enabled })}
        />
        {value.enabled && (
          <View style={styles.groupField}>
            <AppSelect<EvidenceArchiveSettings['destination']>
              label={t('evesense.archive.destination')}
              value={value.destination}
              disabled={disabled}
              options={(['local', 'drive', 'both'] as const).map(
                destination => ({
                  value: destination,
                  label: t(`evesense.archive.destinations.${destination}`),
                }),
              )}
              onSelect={destination => update({ destination })}
            />
          </View>
        )}
        {value.enabled && (
          <SwitchRow
            testID="archive-conversation"
            icon={MessageSquare}
            title={t('evesense.archive.keepConversation')}
            subtitle={t('evesense.archive.conversationHint')}
            value={value.includeConversation}
            disabled={disabled}
            onValueChange={includeConversation =>
              update({ includeConversation })
            }
          />
        )}
        {value.enabled && (
          <SwitchRow
            testID="archive-images"
            icon={ImageIcon}
            title={t('evesense.archive.keepImages')}
            subtitle={t(
              value.policyId === 'expense-evidence-v1'
                ? 'evesense.archive.required.photo'
                : 'evesense.archive.imagesHint',
            )}
            value={value.includeImages}
            disabled={disabled || value.policyId === 'expense-evidence-v1'}
            onValueChange={includeImages => update({ includeImages })}
          />
        )}
      </AppListGroup>
    </>
  );
}
