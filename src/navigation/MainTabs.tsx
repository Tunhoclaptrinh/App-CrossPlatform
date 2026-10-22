import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BookOpen, LayoutGrid, Settings } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppNavigationTabBar } from '@/components';
import { useThemeMode } from '@/hooks';
import { EveSenseHomeScreen } from '@/screens/EveSenseHome';
import { TemplateLibraryScreen } from '@/screens/TemplateLibrary';
import { EveSenseSettingsScreen } from '@/screens/EveSenseSettings';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
type IconProps = { color: string; size: number };
const tabIcons = {
  EveSenseHome: (props: IconProps) => <LayoutGrid {...props} />,
  TemplateLibrary: (props: IconProps) => <BookOpen {...props} />,
  EveSenseSettings: (props: IconProps) => <Settings {...props} />,
};
const tabLabels = {
  EveSenseHome: 'tasks',
  TemplateLibrary: 'library',
  EveSenseSettings: 'settings',
};

function MainTabBar(props: BottomTabBarProps) {
  const { t } = useTranslation();
  return (
    <AppNavigationTabBar
      {...props}
      surface="solid"
      items={props.state.routes.map(route => {
        const name = route.name as keyof MainTabParamList;
        return {
          key: name,
          label: t(`evesense.tabs.${tabLabels[name]}`),
          testID: `tab-${name}`,
          icon: tabIcons[name],
        };
      })}
    />
  );
}
const renderTabBar = (props: BottomTabBarProps) => <MainTabBar {...props} />;

export function MainTabs() {
  const { reduceMotion } = useThemeMode();
  return (
    <Tab.Navigator
      initialRouteName="EveSenseHome"
      backBehavior="initialRoute"
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'fade',
      }}
    >
      <Tab.Screen name="EveSenseHome" component={EveSenseHomeScreen} />
      <Tab.Screen name="TemplateLibrary" component={TemplateLibraryScreen} />
      <Tab.Screen name="EveSenseSettings" component={EveSenseSettingsScreen} />
    </Tab.Navigator>
  );
}
