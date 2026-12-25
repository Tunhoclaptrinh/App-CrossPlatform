import React, { useState } from 'react';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { AppBottomSheet, AppListGroup, AppListItem } from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { SoftIcon } from '@/screens/EveSenseShared';
import { securityFacts } from './securityFacts';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';

export interface SecuritySheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Read-only: how captures and keys are stored and protected. No switches.
 * Each fact shows a one-line summary; tapping it opens the full explanation.
 */
export const SecuritySheet: React.FC<SecuritySheetProps> = ({
  visible,
  onClose,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const connections = useAppStore(state => state.connections);
  const encrypted = connections
    .filter(item => item.provider === 'gateway' && item.encryptionEnabled)
    .map(item => item.name);
  const e2eeStatus = encrypted.length
    ? t('evesense.security.encryptOn', { names: encrypted.join(', ') })
    : t('evesense.security.encryptOff');

  const toggle = (id: string) => setOpen(prev => ({ ...prev, [id]: !prev[id] }));

  const solid = useSolidSheetStyle();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('evesense.security.title')}
      subtitle={t('evesense.security.intro')}
      style={solid}
    >
      <AppListGroup surface="theme">
        {securityFacts(Platform.OS).map(item => {
          const expanded = !!open[item.id];
          const body =
            item.id === 'e2ee'
              ? `${t(`evesense.${item.bodyKey}`)}\n${e2eeStatus}`
              : t(`evesense.${item.bodyKey}`);
          const Chevron = expanded ? ChevronUp : ChevronDown;
          return (
            <AppListItem
              key={item.id}
              testID={`security-fact-${item.id}`}
              title={t(`evesense.${item.titleKey}`)}
              subtitle={expanded ? body : t(`evesense.${item.summaryKey}`)}
              numberOfLinesTitle={3}
              numberOfLinesSubtitle={expanded ? 14 : 2}
              showChevron={false}
              onPress={() => toggle(item.id)}
              accessibilityLabel={`${t(`evesense.${item.titleKey}`)}. ${t(
                expanded ? 'evesense.security.collapse' : 'evesense.security.expand',
              )}`}
              leading={<SoftIcon icon={item.icon} />}
              trailing={<Chevron size={18} color={theme.textSecondary} />}
            />
          );
        })}
      </AppListGroup>
    </AppBottomSheet>
  );
};
