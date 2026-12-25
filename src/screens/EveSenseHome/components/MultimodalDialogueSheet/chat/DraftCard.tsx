import React, { useMemo } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronRight, Ellipsis, LockKeyhole, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import type { ChatStyles } from './styles';
import { createDraftCardStyles } from './draftCardStyles';

export interface DraftRow {
  id: string;
  label: string;
  value: string;
  onPress?: () => void;
}

/** What is about to be sent: compact header with type chip, filled fields, and send controls. */
export const DraftCard: React.FC<{
  styles?: ChatStyles;
  title: string;
  rows: DraftRow[];
  children: React.ReactNode;
}> = ({ title, rows, children }) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const cardStyles = useMemo(() => createDraftCardStyles(theme, isDark), [theme, isDark]);
  const addLabel = t('evesense.chat.add');
  const typeRow = rows.find(row => row.id === 'type');
  const detailRows = rows.filter(row => row.id !== 'type');
  const filledRows = detailRows.filter(row => row.value !== addLabel);
  const emptyRows = detailRows.filter(row => row.value === addLabel);

  return (
    <View style={cardStyles.card} testID="draft-card">
      <View style={cardStyles.header}>
        <AppText style={cardStyles.title}>{title}</AppText>
        {typeRow ? (
          <TouchableOpacity
            testID="draft-field-type"
            accessibilityRole="button"
            accessibilityLabel={`${typeRow.label}: ${typeRow.value}`}
            accessibilityState={{ disabled: !typeRow.onPress }}
            disabled={!typeRow.onPress}
            onPress={typeRow.onPress}
            style={cardStyles.typeChip}
          >
            <AppText style={cardStyles.typeChipText}>{typeRow.value}</AppText>
            {typeRow.onPress ? <ChevronDown size={14} color={cardStyles.accentColor} /> : null}
          </TouchableOpacity>
        ) : null}
      </View>

      {filledRows.length > 0 ? (
        <View style={cardStyles.rowsList}>
          {filledRows.map((row, index) => (
            <TouchableOpacity
              key={row.id}
              testID={`draft-field-${row.id}`}
              accessibilityRole="button"
              accessibilityLabel={`${row.label}: ${row.value}`}
              disabled={!row.onPress}
              onPress={row.onPress}
              style={[cardStyles.fieldRow, index < filledRows.length - 1 && cardStyles.fieldRowDivider]}
            >
              <AppText style={cardStyles.fieldLabel}>{row.label}</AppText>
              <View style={cardStyles.fieldValue}>
                <AppText style={cardStyles.fieldValueText}>
                  {row.value}
                </AppText>
                {row.onPress ? <ChevronRight size={15} color={cardStyles.iconColor} /> : null}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {emptyRows.length > 0 ? (
        <View style={cardStyles.addChipsRow}>
          {emptyRows.map(row => (
            <TouchableOpacity
              key={row.id}
              testID={`draft-field-${row.id}`}
              accessibilityRole="button"
              accessibilityLabel={`${addLabel}: ${row.label}`}
              accessibilityState={{ disabled: !row.onPress }}
              disabled={!row.onPress}
              onPress={row.onPress}
              style={[cardStyles.addChip, !row.onPress && cardStyles.disabled]}
            >
              <Plus size={14} color={cardStyles.accentColor} />
              <AppText style={cardStyles.addChipText}>{row.label}</AppText>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {children}
    </View>
  );
};

export const SendMenuButton: React.FC<{
  styles?: ChatStyles;
  label: string;
  disabled: boolean;
  onPress: () => void;
}> = ({ label, disabled, onPress }) => {
  const { theme, isDark } = useThemeMode();
  const cardStyles = useMemo(() => createDraftCardStyles(theme, isDark), [theme, isDark]);
  return (
    <TouchableOpacity
      testID="send-menu"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[cardStyles.menuButton, disabled && cardStyles.disabled]}
    >
      <Ellipsis size={20} color={cardStyles.textColor} />
    </TouchableOpacity>
  );
};

/** Where the draft will go; a tap opens the choices. */
export const DestinationPill: React.FC<{
  styles?: ChatStyles;
  name: string;
  local: boolean;
  onPress: () => void;
}> = ({ name, local, onPress }) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const cardStyles = useMemo(() => createDraftCardStyles(theme, isDark), [theme, isDark]);
  const label = local
    ? t('evesense.chat.localOnlyDestination')
    : t('evesense.chat.sendToDestination', { destination: name });

  return (
    <TouchableOpacity
      testID="draft-destination"
      accessibilityRole="button"
      accessibilityLabel={`${t('evesense.chat.destination')}: ${label}`}
      onPress={onPress}
      style={cardStyles.destinationLine}
    >
      <LockKeyhole size={13} color={cardStyles.iconColor} />
      <AppText style={cardStyles.destinationText}>
        {label}
      </AppText>
      <ChevronDown size={13} color={cardStyles.iconColor} />
    </TouchableOpacity>
  );
};
