import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, ScrollView, TouchableOpacity, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AlertTriangle, ArrowLeft, CalendarDays, Check, ChevronRight, Package, Receipt, Sparkles, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppSwitch, AppText } from '@/components';
import { HitSlop } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import type { InferredIntent } from '@/types/evesense';
import type { ChatStyles } from './styles';

export const INTENT_ICONS: Record<InferredIntent, LucideIcon> = {
  auto: Sparkles,
  expense: Receipt,
  inventory: Package,
  calendar: CalendarDays,
  incident: AlertTriangle,
};

/**
 * Text for a bubble sized to its content. Android measures some Vietnamese words (stacked marks such as "ẩ")
 * a little narrower than it draws them, so the last word wraps into a line the bubble has no room for.
 * A trailing space is free to overflow the line, which gives that word the room it needs.
 */
export const bubbleText = (text: string) => (Platform.OS === 'android' ? `${text} ` : text);

export const IconButton: React.FC<{
  styles: ChatStyles;
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  testID?: string;
  disabled?: boolean;
  tone?: 'plain' | 'soft' | 'solid' | 'danger';
  accessibilityState?: { expanded?: boolean };
  /** Small button with a wide touch area, for the row under a message. */
  compact?: boolean;
  buttonStyle?: StyleProp<ViewStyle>;
}> = ({ styles, icon: Icon, label, onPress, testID, disabled, tone = 'plain', accessibilityState, compact, buttonStyle }) => (
  <TouchableOpacity
    testID={testID}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ ...accessibilityState, disabled: Boolean(disabled) }}
    disabled={disabled}
    onPress={onPress}
    hitSlop={compact ? HitSlop.xs : undefined}
    style={[
      compact ? styles.footerButton : styles.iconButton,
      buttonStyle,
      disabled && styles.disabled,
    ]}
  >
    <Icon
      size={compact ? 18 : 20}
      color={tone === 'solid' || tone === 'soft' ? styles.accent : tone === 'danger' ? styles.danger : styles.icon}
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
  role?: 'button' | 'tab';
}> = ({ styles, label, onPress, icon: Icon, selected, testID, disabled, role = 'button' }) => (
  <TouchableOpacity
    testID={testID}
    accessibilityRole={role}
    accessibilityLabel={label}
    accessibilityState={{ selected: Boolean(selected), disabled: Boolean(disabled) }}
    disabled={disabled}
    onPress={onPress}
    hitSlop={HitSlop.xs}
    style={[styles.chip, selected && styles.chipOn, disabled && styles.disabled]}
  >
    {Icon ? <Icon size={14} color={styles.accent} /> : null}
    <AppText style={[styles.chipText, selected && styles.chipTextOn]} numberOfLines={1}>{label}</AppText>
  </TouchableOpacity>
);

/** Screen-local tab choices: text emphasis, retaining tab semantics and selection haptics. */
export function TextTabs<T extends string>({ styles, value, options, onChange }: {
  styles: ChatStyles;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const hapticsEnabled = useAppStore(state => state.hapticsEnabled);
  return (
    <View accessibilityRole="tablist" style={styles.choiceTabs}>
      {options.map(option => <Chip key={option.value} styles={styles} role="tab" label={option.label} selected={value === option.value} onPress={() => {
        if (option.value === value) return;
        if (hapticsEnabled) haptics.light();
        onChange(option.value);
      }} />)}
    </View>
  );
}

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

/** Panel drawn inside the chat's existing modal. Full-screen tools keep their layout. */
export const Panel: React.FC<{
  styles: ChatStyles;
  title: string;
  closeLabel: string;
  onClose: () => void;
  full?: boolean;
  centered?: boolean;
  onBack?: () => void;
  backLabel?: string;
  backTestID?: string;
  testID?: string;
  subtitle?: string;
  /** A "Xong" text action instead of the cross, for sheets where nothing needs saving. */
  textClose?: boolean;
  /** A fixed layout (the photo editor) so that dragging never scrolls the page. */
  fixed?: boolean;
  children: React.ReactNode;
}> = ({ styles, title, closeLabel, onClose, full, centered, onBack, backLabel, backTestID, testID, subtitle, textClose, fixed, children }) => {
  const { t } = useTranslation();
  return (
    <View style={[styles.overlay, centered && !full && styles.modalOverlay]} testID={testID} accessibilityViewIsModal>
      {!full && <Pressable testID={testID ? `${testID}-backdrop` : undefined} accessibilityRole="button" accessibilityLabel={closeLabel} style={[styles.veil, centered && styles.modalVeil]} onPress={onClose} />}
      <View style={full ? styles.panelFull : centered ? styles.panelModal : styles.panel}>
        {!full && !centered && <View style={styles.handle} />}
        <View style={styles.panelHeader}>
          {onBack && (
            <TouchableOpacity testID={backTestID} accessibilityRole="button" accessibilityLabel={backLabel ?? t('evesense.chat.send.back')} onPress={onBack} style={styles.panelHeaderButton}>
              <ArrowLeft size={20} color={styles.icon} />
            </TouchableOpacity>
          )}
          <View style={styles.flex}>
            <AppText style={styles.panelTitle} accessibilityRole="header">{title}</AppText>
            {subtitle ? <AppText style={styles.muted}>{subtitle}</AppText> : null}
          </View>
          {textClose ? (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} style={[styles.textAction, centered && styles.panelHeaderButton]}>
              <AppText style={styles.link}>{t('evesense.chat.done')}</AppText>
            </TouchableOpacity>
          ) : centered ? (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} style={styles.panelHeaderButton}>
              <X size={20} color={styles.icon} />
            </TouchableOpacity>
          ) : (
            <IconButton styles={styles} icon={X} label={closeLabel} onPress={onClose} />
          )}
        </View>
        {fixed ? (
          <View style={styles.panelFixed}>{children}</View>
        ) : (
          <ScrollView key={title} style={centered ? styles.modalScroll : undefined} contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled">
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
  /** One choice of several: emphasize the selected text, preserving selection semantics. */
  radio?: boolean;
  chevron?: boolean;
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
          <AppText style={[row.radio ? styles.choiceLabel : styles.strong, row.checked && styles.choiceLabelOn]}>{row.title}</AppText>
          {row.subtitle ? <AppText style={styles.muted}>{row.subtitle}</AppText> : null}
        </View>
        {row.checked ? (
          <Check size={18} color={styles.accent} />
        ) : null}
        {row.toggle ? (
          <AppSwitch accessibilityLabel={row.title} value={row.toggle.value} onValueChange={row.toggle.onChange} />
        ) : null}
        {row.chevron ? <ChevronRight size={18} color={styles.icon} /> : null}
      </TouchableOpacity>
    ))}
  </View>
);
