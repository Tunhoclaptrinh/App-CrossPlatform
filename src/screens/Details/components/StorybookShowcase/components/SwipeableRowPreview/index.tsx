import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { Archive, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppCard, AppText, AppSwipeableRow } from '@/components';
import { useThemeMode } from '@/hooks/useThemeMode';
import { styles } from './styles';

export function SwipeableRowPreview() {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const [openId, setOpenId] = useState<number | null>(null);
  const [removed, setRemoved] = useState<number[]>([]);
  const remove = (id: number) => {
    setOpenId(null);
    setRemoved(current => [...current, id]);
  };
  return (
    <View style={styles.container}>
      <AppText variant="subtitle">{t('swipeableRow.title')}</AppText>
      <AppText variant="caption">{t('swipeableRow.hint')}</AppText>
      {[1, 2]
        .filter(id => !removed.includes(id))
        .map(id => (
          <AppSwipeableRow
            key={id}
            open={openId === id}
            onOpenChange={open =>
              setOpenId(current =>
                open ? id : current === id ? null : current,
              )
            }
            actions={[
              {
                key: 'archive',
                label: t('swipeableRow.archive'),
                icon: <Archive color={theme.primary} size={20} />,
                onPress: () => remove(id),
              },
              {
                key: 'delete',
                label: t('swipeableRow.delete'),
                destructive: true,
                icon: <Trash2 color={theme.errorText} size={20} />,
                onPress: () =>
                  Alert.alert(
                    t('swipeableRow.confirmTitle'),
                    t('swipeableRow.confirmMessage'),
                    [
                      { text: t('common.cancel'), style: 'cancel' },
                      {
                        text: t('common.delete'),
                        style: 'destructive',
                        onPress: () => remove(id),
                      },
                    ],
                  ),
              },
            ]}
          >
            <AppCard surface="solid" gap="sm">
              <AppText>
                {t('swipeableRow.item')} {id}
              </AppText>
              <AppButton
                title={t('swipeableRow.menu')}
                variant="tonal"
                size="sm"
                onPress={() =>
                  setOpenId(current => (current === id ? null : id))
                }
              />
            </AppCard>
          </AppSwipeableRow>
        ))}
      {removed.length === 2 && <AppText>{t('swipeableRow.empty')}</AppText>}
      {removed.length > 0 && (
        <AppButton
          title={t('swipeableRow.reset')}
          variant="ghost"
          size="sm"
          onPress={() => {
            setRemoved([]);
            setOpenId(null);
          }}
        />
      )}
    </View>
  );
}
