import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import type { ChatStyles } from './styles';

export interface DraftRow {
  id: string;
  label: string;
  value: string;
  onPress?: () => void;
}

/** What is about to be sent: editable values on top, then the send controls. */
export const DraftCard: React.FC<{
  styles: ChatStyles;
  title: string;
  caption?: string;
  rows: DraftRow[];
  children: React.ReactNode;
}> = ({ styles, title, caption, rows, children }) => (
  <View style={styles.draftCard} testID="draft-card">
    <View style={styles.between}>
      <AppText style={styles.draftTitle}>{title}</AppText>
      {caption ? <AppText style={styles.muted}>{caption}</AppText> : null}
    </View>
    {rows.map(row => (
      <TouchableOpacity
        key={row.id}
        testID={`draft-field-${row.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${row.label}: ${row.value}`}
        disabled={!row.onPress}
        onPress={row.onPress}
        style={styles.fieldRow}
      >
        <AppText style={styles.muted}>{row.label}</AppText>
        <View style={styles.fieldValue}>
          <AppText style={styles.fieldValueText} numberOfLines={2}>{row.value}</AppText>
          {row.onPress ? <ChevronRight size={14} color={styles.icon} /> : null}
        </View>
      </TouchableOpacity>
    ))}
    {children}
  </View>
);

export const SendMenuButton: React.FC<{
  styles: ChatStyles;
  label: string;
  disabled: boolean;
  onPress: () => void;
}> = ({ styles, label, disabled, onPress }) => (
  <TouchableOpacity
    testID="send-menu"
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled }}
    disabled={disabled}
    onPress={onPress}
    style={[styles.iconButton, styles.iconSolid, disabled && styles.disabled]}
  >
    <ChevronDown size={20} color={styles.onPrimary} />
  </TouchableOpacity>
);

/** Where the draft will go; a tap opens the choices. */
export const DestinationPill: React.FC<{
  styles: ChatStyles;
  name: string;
  local: boolean;
  onPress: () => void;
}> = ({ styles, name, local, onPress }) => {
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      testID="draft-destination"
      accessibilityRole="button"
      accessibilityLabel={`${t('evesense.chat.destination')}: ${name}`}
      onPress={onPress}
      style={styles.destination}
    >
      <View style={[styles.dot, local && styles.dotLocal]} />
      <AppText style={styles.destinationName} numberOfLines={2}>{name}</AppText>
      <ChevronDown size={13} color={styles.icon} />
    </TouchableOpacity>
  );
};
