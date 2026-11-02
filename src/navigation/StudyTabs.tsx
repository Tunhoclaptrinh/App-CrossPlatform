import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton } from '@/components/common/AppButton';
import { ActivityIndicator } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '@/hooks/useThemeMode';
import { useAppStore } from '@/hooks/useAppStore';
import { StudyPage } from '@/components/common/StudyPage';
import { EmptyState } from '@/components/common/EmptyState';
import HomeStack from './HomeStack';
import CourseStack from './CourseStack';
import ScheduleStack from './ScheduleStack';
import AssignmentStack from './AssignmentStack';
import ProfileStack from './ProfileStack';
import type { StudyTabParamList, RootStackParamList } from './types';
import { navigationStyles } from './styles';
import { renderStudyTabBar } from './StudyTabBar';

const Tabs = createBottomTabNavigator<StudyTabParamList>();
export function StudyTabs({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'StudyTabs'>) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const hydrated = useAppStore(s => s.studyHydrated);
  const hydrationFailed = useAppStore(s => s.studyHydrationFailed);
  if (hydrationFailed)
    return (
      <StudyPage title={t('study.appName')}>
        <EmptyState
          title={t('study.storageError')}
          description={t('study.storageErrorBody')}
          actionText={t('study.retry')}
          onActionPress={() => useAppStore.persist.rehydrate()}
        />
        <AppButton
          title={t('study.restoreBackup')}
          onPress={() => navigation.navigate('StudyDataTools')}
        />
      </StudyPage>
    );
  if (!hydrated)
    return (
      <StudyPage title={t('study.appName')} subtitle={t('study.loading')}>
        <ActivityIndicator color={theme.primary} />
      </StudyPage>
    );
  return (
    <Tabs.Navigator
      tabBar={renderStudyTabBar}
      screenOptions={{ headerShown: false, sceneStyle: navigationStyles.scene }}
    >
      <Tabs.Screen name="Overview" component={HomeStack} />
      <Tabs.Screen name="Courses" component={CourseStack} />
      <Tabs.Screen name="Timetable" component={ScheduleStack} />
      <Tabs.Screen name="Assignments" component={AssignmentStack} />
      <Tabs.Screen name="Profile" component={ProfileStack} />
    </Tabs.Navigator>
  );
}
