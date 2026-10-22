import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SplashScreen } from '@/screens/Splash';
import { HomeScreen } from '@/screens/Home';
import { DetailsScreen } from '@/screens/Details';
import { LayoutLabScreen } from '@/screens/LayoutLab';
import { AuthScreen } from '@/screens/Auth';
import { SecuritySettingsScreen } from '@/screens/SecuritySettings';
import { EveSenseHomeScreen } from '@/screens/EveSenseHome';
import { TemplateLibraryScreen } from '@/screens/TemplateLibrary';
import { TemplateDetailsScreen } from '@/screens/TemplateDetails';
import { QuickTaskEditorScreen } from '@/screens/QuickTaskEditor';
import { useThemeMode } from '@/hooks';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { theme: themeColors } = useThemeMode();

  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{
        headerStyle: {
          backgroundColor: themeColors.background,
        },
        headerShadowVisible: false,
        headerTintColor: themeColors.text,
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 17,
        },
        contentStyle: {
          backgroundColor: themeColors.background,
        },
      }}
    >
      <Stack.Screen
        name="Splash"
        component={SplashScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="EveSenseHome"
        component={EveSenseHomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="TemplateLibrary" component={TemplateLibraryScreen} options={{ headerShown: false }} />
      <Stack.Screen name="TemplateDetails" component={TemplateDetailsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="QuickTaskEditor" component={QuickTaskEditorScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Details"
        component={DetailsScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="LayoutLab"
        component={LayoutLabScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Auth"
        component={AuthScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="SecuritySettings"
        component={SecuritySettingsScreen}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
};
