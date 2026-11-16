export interface AppMessageComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: (text: string) => void;
  onImagePress?: () => void;
  onLocationPress?: () => void;
  busy?: boolean;
  error?: string;
}
