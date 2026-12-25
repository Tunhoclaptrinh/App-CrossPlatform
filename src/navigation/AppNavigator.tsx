import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SplashScreen } from '@/screens/Splash';
import { HomeScreen } from '@/screens/Home';
import { DetailsScreen } from '@/screens/Details';
import { LayoutLabScreen } from '@/screens/LayoutLab';
import { AuthScreen } from '@/screens/Auth';
import { GoogleAccountScreen } from '@/screens/Auth/GoogleAccountScreen';
import { GatewayAuthScreen } from '@/screens/Auth/GatewayAuthScreen';
import { GatewayDeviceAdminScreen } from '@/screens/EveSenseSettings/components/ConnectionOverview/GatewayDeviceAdmin';
import { SecuritySettingsScreen } from '@/screens/SecuritySettings';
import { TemplateDetailsScreen } from '@/screens/TemplateDetails';
import { QuickTaskEditorScreen } from '@/screens/QuickTaskEditor';
import { GestureVoiceSettingsScreen } from '@/screens/GestureVoiceSettings';
import { AppearanceSettingsScreen } from '@/screens/AppearanceSettings';
import { AdvancedSettingsScreen } from '@/screens/AdvancedSettings';
import { useThemeMode } from '@/hooks';
import { MainTabs } from './MainTabs';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { reduceMotion } = useThemeMode();
  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'slide_from_right',
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="GoogleAccount" component={GoogleAccountScreen} />
      <Stack.Screen name="GatewayAuth" component={GatewayAuthScreen} />
      <Stack.Screen name="GatewayDeviceAdmin" component={GatewayDeviceAdminScreen} />
      <Stack.Screen name="TemplateDetails" component={TemplateDetailsScreen} />
      <Stack.Screen name="QuickTaskEditor" component={QuickTaskEditorScreen} />
      <Stack.Screen
        name="GestureVoiceSettings"
        component={GestureVoiceSettingsScreen}
      />
      <Stack.Screen name="AdvancedSettings" component={AdvancedSettingsScreen} />
      <Stack.Screen name="AppearanceSettings" component={AppearanceSettingsScreen} />
      {__DEV__ && (
        <Stack.Group>
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Details" component={DetailsScreen} />
          <Stack.Screen name="LayoutLab" component={LayoutLabScreen} />
          <Stack.Screen name="Auth" component={AuthScreen} />
          <Stack.Screen
            name="SecuritySettings"
            component={SecuritySettingsScreen}
          />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
};
