import React from 'react';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppBottomSheet, AppListGroup, AppListItem } from '@/components';
import { useAppStore } from '@/hooks';
import { SoftIcon } from '@/screens/EveSenseShared';
import { securityFacts } from './securityFacts';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';

export interface SecuritySheetProps {
  visible: boolean;
  onClose: () => void;
}

/** Read-only: how captures and keys are stored and protected. No switches. */
export const SecuritySheet: React.FC<SecuritySheetProps> = ({
  visible,
  onClose,
}) => {
  const { t } = useTranslation();
  const connections = useAppStore(state => state.connections);
  const encrypted = connections
    .filter(item => item.provider === 'gateway' && item.encryptionEnabled)
    .map(item => item.name);
  const e2eeStatus = encrypted.length
    ? t('evesense.security.encryptOn', { names: encrypted.join(', ') })
    : t('evesense.security.encryptOff');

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
        {securityFacts(Platform.OS).map(item => (
          <AppListItem
            key={item.id}
            testID={`security-fact-${item.id}`}
            title={t(`evesense.${item.titleKey}`)}
            subtitle={
              item.id === 'e2ee'
                ? `${t(`evesense.${item.bodyKey}`)}\n${e2eeStatus}`
                : t(`evesense.${item.bodyKey}`)
            }
            numberOfLinesTitle={3}
            numberOfLinesSubtitle={14}
            showChevron={false}
            leading={<SoftIcon icon={item.icon} />}
          />
        ))}
      </AppListGroup>
    </AppBottomSheet>
  );
};
