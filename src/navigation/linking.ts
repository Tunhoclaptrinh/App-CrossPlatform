import { LinkingOptions } from '@react-navigation/native';
import { RootStackParamList } from './types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['reactnative://', 'https://reactnativebase.app'],
  config: {
    initialRouteName: 'MainTabs',
    screens: {
      MainTabs: {
        path: '',
        initialRouteName: 'EveSenseHome',
        screens: {
          EveSenseHome: '',
          Activity: 'activity',
          TemplateLibrary: 'templates',
          EveSenseSettings: 'settings',
        },
      },
      TemplateDetails: 'templates/:templateId',
      QuickTaskEditor: 'tasks/configure/:templateId/:taskId?',
      GestureVoiceSettings: 'settings/shortcuts',
      AdvancedSettings: 'settings/advanced',
      AppearanceSettings: 'settings/appearance',
      Splash: 'splash',
      Home: 'home',
      Details: 'details/:itemId',
    },
  },
};
