import { getStateFromPath } from '@react-navigation/native';
import type { LinkingOptions } from '@react-navigation/native';
import { gatewayAdminBase } from '@/services/evesense/gatewayAdmin';
import type { RootStackParamList } from './types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['reactnative://', 'https://reactnativebase.app', 'evesense://'],
  filter: url => !url.startsWith('evesense://') || url.startsWith('evesense://auth/dashboard-login?'),
  getStateFromPath(path, config) {
    const [route, query] = path.replace(/^\/+/, '').split('?', 2);
    if (route !== 'auth/dashboard-login') return getStateFromPath(path, config);

    const params = new URLSearchParams(query);
    const base = params.get('base');
    if (!base || base.length > 2048 || params.getAll('base').length !== 1 || /[?#]/.test(base) ||
        gatewayAdminBase(base + '/v1/tasks/dispatch') !== base) return undefined;

    const workflow = params.get('workflow');
    const workflowId = workflow && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(workflow) ? workflow : undefined;
    return { routes: [
      { name: 'MainTabs' },
      { name: 'GatewayAuth', params: { base, fromDashboard: true, workflowId } },
    ] };
  },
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
