import React from 'react';
import { Pressable, ScrollView, TouchableOpacity, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Check, X } from 'lucide-react-native';
import { AppSwitch, AppText } from '@/components';
import type { ChatStyles } from './styles';

export const IconButton: React.FC<{
  styles: ChatStyles;
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  testID?: string;
  disabled?: boolean;
  tone?: 'plain' | 'soft' | 'solid' | 'danger';
  accessibilityState?: { expanded?: boolean };
}> = ({ styles, icon: Icon, label, onPress, testID, disabled, tone = 'plain', accessibilityState }) => (
  <TouchableOpacity
    testID={testID}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ ...accessibilityState, disabled: Boolean(disabled) }}
    disabled={disabled}
    onPress={onPress}
    style={[
      styles.iconButton,
      tone === 'soft' && styles.iconSoft,
      tone === 'solid' && styles.iconSolid,
      disabled && styles.disabled,
    ]}
  >
    <Icon
      size={20}
      color={tone === 'solid' ? styles.white : tone === 'soft' ? styles.accent : tone === 'danger' ? styles.danger : styles.icon}
    />
  </TouchableOpacity>
);

export const Chip: React.FC<{
  styles: ChatStyles;
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  selected?: boolean;
  testID?: string;
  disabled?: boolean;
}> = ({ styles, label, onPress, icon: Icon, selected, testID, disabled }) => (
  <TouchableOpacity
    testID={testID}
    accessibilityRole="button"
    accessibilityState={{ selected: Boolean(selected), disabled: Boolean(disabled) }}
    disabled={disabled}
    onPress={onPress}
    style={[styles.chip, selected && styles.chipOn, disabled && styles.disabled]}
  >
    {Icon ? <Icon size={14} color={selected ? styles.white : styles.accent} /> : null}
    <AppText style={[styles.chipText, selected && styles.chipTextOn]} numberOfLines={1}>{label}</AppText>
  </TouchableOpacity>
);

const WAVE = [8, 16, 11, 22, 14, 26, 18, 10, 20, 12, 24, 9, 15, 7];

/** Decorative sound bars (not a measurement of the audio). */
export const Wave: React.FC<{ styles: ChatStyles }> = ({ styles }) => (
  <View style={styles.wave} importantForAccessibility="no-hide-descendants">
    {WAVE.map((height, index) => (
      <View key={index} style={[styles.waveBar, { height }]} />
    ))}
  </View>
);

/** Bottom panel drawn inside the chat (no nested modal). */
export const Panel: React.FC<{
  styles: ChatStyles;
  title: string;
  closeLabel: string;
  onClose: () => void;
  full?: boolean;
  testID?: string;
  children: React.ReactNode;
}> = ({ styles, title, closeLabel, onClose, full, testID, children }) => (
  <View style={styles.overlay} testID={testID}>
    {!full && <Pressable accessibilityLabel={closeLabel} style={styles.veil} onPress={onClose} />}
    <View style={full ? styles.panelFull : styles.panel}>
      <View style={styles.panelHeader}>
        <AppText style={styles.panelTitle} accessibilityRole="header">{title}</AppText>
        <IconButton styles={styles} icon={X} label={closeLabel} onPress={onClose} />
      </View>
      <ScrollView contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </View>
  </View>
);

export interface RowSpec {
  key: string;
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  testID?: string;
  disabled?: boolean;
  checked?: boolean;
  toggle?: { value: boolean; onChange: (value: boolean) => void };
  onPress?: () => void;
}

export const Rows: React.FC<{ styles: ChatStyles; rows: RowSpec[] }> = ({ styles, rows }) => (
  <View style={styles.group}>
    {rows.map((row, index) => (
      <TouchableOpacity
        key={row.key}
        testID={row.testID}
        accessibilityRole="button"
        accessibilityState={{ disabled: Boolean(row.disabled), selected: row.checked }}
        disabled={row.disabled || !row.onPress}
        onPress={row.onPress}
        style={[styles.row, index < rows.length - 1 && styles.rowDivider, row.disabled && styles.disabled]}
      >
        <row.icon size={19} color={styles.accent} />
        <View style={styles.rowText}>
          <AppText style={styles.strong}>{row.title}</AppText>
          {row.subtitle ? <AppText style={styles.muted}>{row.subtitle}</AppText> : null}
        </View>
        {row.checked ? <Check size={18} color={styles.accent} /> : null}
        {row.toggle ? (
          <AppSwitch accessibilityLabel={row.title} value={row.toggle.value} onValueChange={row.toggle.onChange} />
        ) : null}
      </TouchableOpacity>
    ))}
  </View>
);
