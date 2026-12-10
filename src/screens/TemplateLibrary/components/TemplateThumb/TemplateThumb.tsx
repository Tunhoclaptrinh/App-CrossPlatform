import React, { useMemo } from 'react';
import { View } from 'react-native';
import {
  Camera,
  CalendarCheck,
  ClipboardList,
  FileText,
  Mic,
  Sparkles,
  type LucideIcon,
} from 'lucide-react-native';
import { Palette } from '@/constants';
import { useThemeMode } from '@/hooks';
import type { EveSenseInput } from '@/types/evesense';
import { createThumbStyles } from './styles';

const INPUT_ICONS: Record<EveSenseInput, LucideIcon> = {
  photo: Camera,
  itemDetails: FileText,
  calendarForm: ClipboardList,
  file: FileText,
  conversation: Mic,
};

export interface TemplateThumbProps {
  icon: LucideIcon;
  color: string;
  input: EveSenseInput;
  /** Calendar runs on the phone, so its last step is not AI. */
  onDevice?: boolean;
  large?: boolean;
}

/** Drawn thumbnail of the template's flow: what goes in, the template, what handles it. */
export const TemplateThumb: React.FC<TemplateThumbProps> = ({
  icon: Icon,
  color,
  input,
  onDevice,
  large,
}) => {
  const { isDark } = useThemeMode();
  const styles = useMemo(() => createThumbStyles(color, isDark, large), [color, isDark, large]);
  const InputIcon = INPUT_ICONS[input];
  const OutputIcon = onDevice ? CalendarCheck : Sparkles;
  const small = large ? 18 : 13;
  return (
    <View style={styles.thumb} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {large && (
        <>
          <View style={styles.blobLeft} />
          <View style={styles.blobRight} />
        </>
      )}
      <View style={styles.node}>
        <InputIcon size={small} color={color} strokeWidth={2.3} />
      </View>
      <View style={styles.link} />
      <View style={styles.main}>
        <Icon size={large ? 30 : 21} color={Palette.white} strokeWidth={2.2} />
      </View>
      <View style={styles.link} />
      <View style={styles.node}>
        <OutputIcon size={small} color={color} strokeWidth={2.3} />
      </View>
    </View>
  );
};
