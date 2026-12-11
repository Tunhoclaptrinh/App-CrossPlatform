import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, TouchableOpacity, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AlertTriangle, CalendarDays, Check, Package, Receipt, Sparkles, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppSwitch, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import type { InferredIntent } from '@/types/evesense';
import type { ChatStyles } from './styles';

export const INTENT_ICONS: Record<InferredIntent, LucideIcon> = {
  auto: Sparkles,
  expense: Receipt,
  inventory: Package,
  calendar: CalendarDays,
  incident: AlertTriangle,
};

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
      color={tone === 'solid' ? styles.onPrimary : tone === 'soft' ? styles.accent : tone === 'danger' ? styles.danger : styles.icon}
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
    {Icon ? <Icon size={14} color={selected ? styles.onPrimary : styles.accent} /> : null}
    <AppText style={[styles.chipText, selected && styles.chipTextOn]} numberOfLines={1}>{label}</AppText>
  </TouchableOpacity>
);

const WAVE = [8, 16, 11, 22, 14, 26, 18, 10, 20, 12, 24, 9, 15, 7];

/** Decorative sound bars (not a measurement of the audio); they move while recording. */
export const Wave: React.FC<{ styles: ChatStyles; inverse?: boolean; live?: boolean }> = ({ styles, inverse, live }) => {
  const { reduceMotion } = useThemeMode();
  const pulse = useRef(new Animated.Value(1)).current;
  const moving = Boolean(live) && !reduceMotion;
  useEffect(() => {
    if (!moving) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 450, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 450, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(1);
    };
  }, [moving, pulse]);
  return (
    <Animated.View style={[styles.wave, moving && { transform: [{ scaleY: pulse }] }]} importantForAccessibility="no-hide-descendants">
      {WAVE.map((height, index) => (
        <View key={index} style={[styles.waveBar, inverse && styles.waveBarOn, { height }]} />
      ))}
    </Animated.View>
  );
};

/** Bottom panel drawn inside the chat (no nested modal). */
export const Panel: React.FC<{
  styles: ChatStyles;
  title: string;
  closeLabel: string;
  onClose: () => void;
  full?: boolean;
  testID?: string;
  subtitle?: string;
  /** A "Xong" text action instead of the cross, for sheets where nothing needs saving. */
  textClose?: boolean;
  /** A fixed layout (the photo editor) so that dragging never scrolls the page. */
  fixed?: boolean;
  children: React.ReactNode;
}> = ({ styles, title, closeLabel, onClose, full, testID, subtitle, textClose, fixed, children }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.overlay} testID={testID}>
      {!full && <Pressable accessibilityLabel={closeLabel} style={styles.veil} onPress={onClose} />}
      <View style={full ? styles.panelFull : styles.panel}>
        {!full && <View style={styles.handle} />}
        <View style={styles.panelHeader}>
          <View style={styles.flex}>
            <AppText style={styles.panelTitle} accessibilityRole="header">{title}</AppText>
            {subtitle ? <AppText style={styles.muted}>{subtitle}</AppText> : null}
          </View>
          {textClose ? (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} style={styles.textAction}>
              <AppText style={styles.link}>{t('evesense.chat.done')}</AppText>
            </TouchableOpacity>
          ) : (
            <IconButton styles={styles} icon={X} label={closeLabel} onPress={onClose} />
          )}
        </View>
        {fixed ? (
          <View style={styles.panelFixed}>{children}</View>
        ) : (
          <ScrollView contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        )}
      </View>
    </View>
  );
};

export interface RowSpec {
  key: string;
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  testID?: string;
  disabled?: boolean;
  checked?: boolean;
  /** One choice of several: shows an empty circle until picked. */
  radio?: boolean;
  tone?: 'danger';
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
        <View style={styles.rowIcon}>
          <row.icon size={17} color={styles.accent} />
        </View>
        <View style={styles.rowText}>
          <AppText style={styles.strong}>{row.title}</AppText>
          {row.subtitle ? <AppText style={styles.muted}>{row.subtitle}</AppText> : null}
        </View>
        {row.radio ? (
          <View style={[styles.radio, row.checked && styles.radioOn]}>
            {row.checked ? <Check size={14} color={styles.onPrimary} /> : null}
          </View>
        ) : row.checked ? (
          <Check size={18} color={styles.accent} />
        ) : null}
        {row.toggle ? (
          <AppSwitch accessibilityLabel={row.title} value={row.toggle.value} onValueChange={row.toggle.onChange} />
        ) : null}
      </TouchableOpacity>
    ))}
  </View>
);
