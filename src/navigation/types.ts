import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { EveSenseTemplateId } from '@/types/evesense';

export type RootStackParamList = {
  Splash: undefined;
  EveSenseHome: undefined;
  TemplateLibrary: undefined;
  TemplateDetails: { templateId: EveSenseTemplateId };
  QuickTaskEditor: { templateId: EveSenseTemplateId; taskId?: string };
  Home: undefined;
  Details: {
    itemId: string;
    title: string;
    description: string;
  };
  LayoutLab: undefined;
  Auth: undefined;
  SecuritySettings: undefined;
};

export type SplashScreenProps = NativeStackScreenProps<RootStackParamList, 'Splash'>;
export type EveSenseHomeScreenProps = NativeStackScreenProps<RootStackParamList, 'EveSenseHome'>;
export type TemplateLibraryScreenProps = NativeStackScreenProps<RootStackParamList, 'TemplateLibrary'>;
export type TemplateDetailsScreenProps = NativeStackScreenProps<RootStackParamList, 'TemplateDetails'>;
export type QuickTaskEditorScreenProps = NativeStackScreenProps<RootStackParamList, 'QuickTaskEditor'>;
export type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
export type DetailsScreenProps = NativeStackScreenProps<RootStackParamList, 'Details'>;
export type LayoutLabScreenProps = NativeStackScreenProps<RootStackParamList, 'LayoutLab'>;
export type AuthScreenProps = NativeStackScreenProps<RootStackParamList, 'Auth'>;
export type SecuritySettingsScreenProps = NativeStackScreenProps<RootStackParamList, 'SecuritySettings'>;
