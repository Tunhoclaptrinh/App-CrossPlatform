import React from 'react';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { MessageCircle, Users, Bell, Settings } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppNavigationTabBar } from '@/components';
import { useThemeMode } from '@/hooks';
import type { ChatTabParams } from './types';
import { InboxScreen } from '@/screens/Chat/InboxScreen';
import { ContactsScreen } from '@/screens/Chat/ContactsScreen';
import { NoticesScreen } from '@/screens/Chat/NoticesScreen';
import { ChatSettingsScreen } from '@/screens/Chat/SettingsScreen';

const Tabs = createBottomTabNavigator<ChatTabParams>();
const icons = {
  Inbox: ({ size, color }: IconProps) => (
    <MessageCircle size={size} color={color} />
  ),
  Contacts: ({ size, color }: IconProps) => <Users size={size} color={color} />,
  Notices: ({ size, color }: IconProps) => <Bell size={size} color={color} />,
  ChatSettings: ({ size, color }: IconProps) => (
    <Settings size={size} color={color} />
  ),
};
type IconProps = { size: number; color: string };
function ChatTabBar(props: BottomTabBarProps) {
  const { t } = useTranslation();
  const { themeStyle } = useThemeMode();
  return (
    <AppNavigationTabBar
      {...props}
      variant={themeStyle === 'apple-glass' ? 'floating-pill' : 'standard'}
      items={props.state.routes.map(route => {
        const name = route.name as keyof ChatTabParams;
        return {
          key: name,
          label: t(`practiceChat.tabs.${name}`),
          icon: icons[name],
          accessibilityLabel: t(`practiceChat.tabs.${name}`),
        };
      })}
    />
  );
}
const renderTabBar = (props: BottomTabBarProps) => <ChatTabBar {...props} />;
export function ChatTabs() {
  return (
    <Tabs.Navigator
      tabBar={renderTabBar}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="Inbox" component={InboxScreen} />
      <Tabs.Screen name="Contacts" component={ContactsScreen} />
      <Tabs.Screen name="Notices" component={NoticesScreen} />
      <Tabs.Screen name="ChatSettings" component={ChatSettingsScreen} />
    </Tabs.Navigator>
  );
}
