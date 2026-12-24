import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type {
  CompositeScreenProps,
  NavigatorScreenParams,
} from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { EveSenseTemplateId } from '@/types/evesense';

export type MainTabParamList = {
  EveSenseHome: undefined;
  Activity: undefined;
  TemplateLibrary: undefined;
  EveSenseSettings: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  TemplateDetails: { templateId: EveSenseTemplateId };
  QuickTaskEditor: { templateId: EveSenseTemplateId; taskId?: string };
  GestureVoiceSettings: undefined;
  AdvancedSettings: undefined;
  AppearanceSettings: undefined;
  Home: undefined;
  Details: {
    itemId: string;
    title: string;
    description: string;
  };
  LayoutLab: undefined;
  Auth: undefined;
  GoogleAccount: undefined;
  GatewayAuth: { base: string; fromDashboard?: boolean; workflowId?: string };
  GatewayDeviceAdmin: { connectionId: string } | { gatewayBase: string };
  SecuritySettings: undefined;
};

export type SplashScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Splash'
>;
export type EveSenseHomeScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'EveSenseHome'>,
  NativeStackScreenProps<RootStackParamList>
>;
export type ActivityScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Activity'>,
  NativeStackScreenProps<RootStackParamList>
>;
export type AdvancedSettingsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'AdvancedSettings'
>;
export type TemplateLibraryScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'TemplateLibrary'>,
  NativeStackScreenProps<RootStackParamList>
>;
export type EveSenseSettingsScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'EveSenseSettings'>,
  NativeStackScreenProps<RootStackParamList>
>;
export type TemplateDetailsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'TemplateDetails'
>;
export type QuickTaskEditorScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'QuickTaskEditor'
>;
export type HomeScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Home'
>;
export type DetailsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Details'
>;
export type LayoutLabScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'LayoutLab'
>;
export type AuthScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Auth'
>;
export type GoogleAccountScreenProps = NativeStackScreenProps<RootStackParamList, 'GoogleAccount'>;
export type GatewayAuthScreenProps = NativeStackScreenProps<RootStackParamList, 'GatewayAuth'>;
export type GatewayDeviceAdminScreenProps = NativeStackScreenProps<RootStackParamList, 'GatewayDeviceAdmin'>;
export type SecuritySettingsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'SecuritySettings'
>;
export type AppearanceSettingsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'AppearanceSettings'
>;
