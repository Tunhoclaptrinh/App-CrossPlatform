import { LinkingOptions } from '@react-navigation/native';
import { RootStackParamList } from './types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['reactnative://', 'https://reactnativebase.app'],
  config: {
    screens: {
      EveSenseHome: '',
      TemplateLibrary: 'templates',
      TemplateDetails: 'templates/:templateId',
      QuickTaskEditor: 'tasks/configure/:templateId/:taskId?',
      Splash: 'splash',
      Home: 'home',
      Details: 'details/:itemId',
    },
  },
};
