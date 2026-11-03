import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { RootStackParamList, MainTabParamList } from '@/navigation/types';

export type GestureVoiceSettingsScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'GestureVoiceSettings'>,
  NativeStackScreenProps<RootStackParamList>
>;

