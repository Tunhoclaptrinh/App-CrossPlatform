import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BookOpen, LayoutGrid, Settings, Zap } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBottomNav } from '@/components';
import { useKeyboard, useThemeMode } from '@/hooks';
import { EveSenseHomeScreen } from '@/screens/EveSenseHome';
import { GestureVoiceSettingsScreen } from '@/screens/GestureVoiceSettings';
import { TemplateLibraryScreen } from '@/screens/TemplateLibrary';
import { EveSenseSettingsScreen } from '@/screens/EveSenseSettings';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabIcons = {
  EveSenseHome: LayoutGrid,
  GestureVoiceSettings: Zap,
  TemplateLibrary: BookOpen,
  EveSenseSettings: Settings,
};

const tabLabels = {
  EveSenseHome: 'tasks',
  GestureVoiceSettings: 'gestures',
  TemplateLibrary: 'library',
  EveSenseSettings: 'settings',
};

function MainTabBar({ state, navigation }: BottomTabBarProps) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const { isKeyboardVisible } = useKeyboard();

  return (
    <AppBottomNav
      variant="floating-pill"
      indicatorStyle="pill"
      hidden={isKeyboardVisible}
      activeKey={state.routes[state.index].key}
      items={state.routes.map(route => {
        const name = route.name as keyof MainTabParamList;
        const Icon = tabIcons[name];
        const isFocused = route.key === state.routes[state.index].key;
        return {
          key: route.key,
          label: t(`evesense.tabs.${tabLabels[name]}`),
          testID: `tab-${name}`,
          icon: (
            <Icon
              color={isFocused ? theme.primary : theme.textSecondary}
              size={20}
            />
          ),
          onLongPress: () =>
            navigation.emit({ type: 'tabLongPress', target: route.key }),
        };
      })}
      onChange={key => {
        const route = state.routes.find(item => item.key === key);
        if (!route) return;
        const event = navigation.emit({
          type: 'tabPress',
          target: key,
          canPreventDefault: true,
        });
        if (!event.defaultPrevented && key !== state.routes[state.index].key) {
          navigation.navigate(route.name, route.params);
        }
      }}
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
      <Tab.Screen
        name="GestureVoiceSettings"
        component={GestureVoiceSettingsScreen}
      />
      <Tab.Screen name="TemplateLibrary" component={TemplateLibraryScreen} />
      <Tab.Screen name="EveSenseSettings" component={EveSenseSettingsScreen} />
    </Tab.Navigator>
  );
}
