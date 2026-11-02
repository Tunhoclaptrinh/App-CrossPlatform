import { useSync } from '@/context/SyncContext';
import { AppCard } from '../AppCard';
import { AppText } from '../AppText';
import { AppButton } from '../AppButton';
import { EmptyState } from '../EmptyState';
import { refreshStudy } from '@/services/study/syncEngine';
import { formatLastUpdated } from '@/utils/date';
import React, { useContext, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { Palette, Plus, Pencil, RefreshCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '@/hooks/useAppStore';
import { useThemeMode } from '@/hooks/useThemeMode';
import { ScreenWrapper } from '../ScreenWrapper';
import { AppHeader } from '../AppHeader';
import { AppScrollView } from '../AppScrollView';
import { ThemeStudioModal } from '../ThemeStudioModal';
import type { StudyPageProps } from './types';
import { createStyles } from './styles';

export function StudyPage({
  title,
  subtitle,
  children,
  scrollable,
  onBack,
  action,
  onAdd,
  onEdit,
}: StudyPageProps) {
  const { t } = useTranslation();
  const remote = useAppStore(s => s.studyRemote);
  const sync = useSync();
  const cached = remote.cache.snapshot;
  const unavailable = remote.enabled && !cached;

  const appearance = useThemeMode();
  const storageFailed = useAppStore(s => s.studyHydrationFailed);
  const { theme, isGlassTheme } = appearance;
  const [studioOpen, setStudioOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const tabBarHeight = useContext(BottomTabBarHeightContext);
  const bottomInset = tabBarHeight ?? (onBack ? 0 : insets.bottom);
  const styles = useMemo(
    () => createStyles(appearance, bottomInset),
    [appearance, bottomInset],
  );
  const scrollInsets = useMemo(
    () => ({ top: 0, bottom: bottomInset }),
    [bottomInset],
  );
  const content =
    typeof children === 'function'
      ? children({
          contentContainerStyle: styles.contentInsets,
          scrollIndicatorInsets: scrollInsets,
        })
      : children;
  const status = remote.enabled ? (
    <AppCard
      padding="sm"
      style={[styles.remoteStatus, !scrollable && styles.remoteMargin]}
    >
      <View style={styles.syncRow}>
        <View style={styles.syncText}>
          <AppText variant="caption" color={theme.textSecondary}>
            {cached
              ? t('study.lastUpdated', {
                  value: formatLastUpdated(cached.savedAt),
                })
              : t('study.noServerData')}
          </AppText>
          {sync.pendingCount > 0 && (
            <AppText variant="caption" color={theme.warningText}>
              {t('study.pendingChanges', { count: sync.pendingCount })}
            </AppText>
          )}
        </View>
        <AppButton
          accessibilityLabel={t('study.refreshAndSync')}
          variant="ghost"
          size="md"
          leftIcon={<RefreshCw size={20} color={theme.primary} />}
          loading={remote.refreshing || sync.syncing}
          onPress={refreshStudy}
        />
      </View>
      {remote.error && <AppText color={theme.errorText}>{remote.error}</AppText>}
      {remote.notice && <AppText>{remote.notice}</AppText>}
    </AppCard>
  ) : null;
  const actions = [
    ...(onAdd
      ? [
          {
            id: 'add',
            icon: <Plus size={20} color={theme.primary} />,
            accessibilityLabel: t('study.add'),
            onPress: onAdd,
          },
        ]
      : []),
    ...(onEdit
      ? [
          {
            id: 'edit',
            icon: <Pencil size={20} color={theme.primary} />,
            accessibilityLabel: t('study.edit'),
            onPress: onEdit,
          },
        ]
      : []),
    {
      id: 'theme',
      icon: <Palette size={20} color={theme.primary} />,
      accessibilityLabel: t('study.customizeAppearance'),
      onPress: () => setStudioOpen(true),
    },
  ];
  return (
    <ScreenWrapper
      edges={onBack ? ['left', 'right', 'bottom'] : ['left', 'right']}
      disableMeshBackground
      disableKeyboardDismiss
    >
      <AppHeader
        title={title}
        subtitle={subtitle}
        showBack={Boolean(onBack)}
        onBack={onBack}
        backTitle={t('study.back')}
        variant={appearance.headerVariant}
        size={appearance.headerSize}
        titleAlign="left"
        backStyle={appearance.headerBackStyle}
        actionStyle={appearance.headerActionStyle}
        titleStyle={styles.headerTitle}
        subtitleStyle={styles.headerSubtitle}
        tintColor={appearance.headerTintColor}
        backgroundColor={appearance.headerBgColor}
        borderRadius={appearance.headerBorderRadius}
        transparent={
          isGlassTheme &&
          !appearance.headerBgColor &&
          appearance.headerVariant === 'standard'
        }
        rightActions={storageFailed ? [] : actions}
        rightAction={action}
      />
      {unavailable ? (
        <View style={styles.unavailable}>
          {remote.loading || remote.refreshing ? (
            <ActivityIndicator color={theme.primary} />
          ) : (
            <EmptyState
              title={
                remote.online ? 'Chưa tải được dữ liệu' : 'Bạn đang offline'
              }
              description={
                remote.error ??
                'Chưa có cache. Kết nối máy chủ rồi nhấn Thử lại.'
              }
              actionText="Thử lại"
              onActionPress={refreshStudy}
            />
          )}
        </View>
      ) : scrollable ? (
        <AppScrollView
          style={styles.body}
          contentContainerStyle={[styles.content, styles.contentInsets]}
          contentInsetAdjustmentBehavior="never"
          indicatorInsets={scrollInsets}
          scrollIndicatorInsets={scrollInsets}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            remote.enabled ? (
              <RefreshControl
                refreshing={remote.refreshing}
                onRefresh={refreshStudy}
              />
            ) : undefined
          }
        >
          {status}
          {content}
        </AppScrollView>
      ) : (
        <View
          style={[
            styles.body,
            typeof children !== 'function' && styles.contentInsets,
          ]}
        >
          {status}
          {content}
        </View>
      )}
      {studioOpen && (
        <ThemeStudioModal visible onClose={() => setStudioOpen(false)} />
      )}
    </ScreenWrapper>
  );
}
