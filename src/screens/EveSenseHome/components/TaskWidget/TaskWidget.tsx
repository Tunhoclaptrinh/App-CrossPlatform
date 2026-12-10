import React, { useMemo } from 'react';
import { TouchableOpacity, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { ArrowRight, PencilLine, Sparkles } from 'lucide-react-native';
import { AppText } from '@/components';
import {
  GlassSheen,
  GradientSurface,
  PressableScale,
  tint,
  vividBase,
} from '@/screens/EveSenseShared';
import { createWidgetStyles, WIDGET_HIT_SLOP } from './styles';

export interface TaskWidgetProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
  disabled?: boolean;
  testID?: string;
  editTestID?: string;
  accessibilityLabel?: string;
  editLabel?: string;
  onRun?: () => void;
  onEdit?: () => void;
}

/** iOS home-screen style widget for a saved quick task. */
export const TaskWidget: React.FC<TaskWidgetProps> = ({
  title,
  subtitle,
  icon: Icon,
  color,
  disabled,
  testID,
  editTestID,
  accessibilityLabel,
  editLabel,
  onRun,
  onEdit,
}) => {
  const base = useMemo(() => vividBase(color), [color]);
  const styles = useMemo(() => createWidgetStyles(base), [base]);
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled || !onRun}
      onPress={onRun}
      style={styles.widget}
    >
      <GradientSurface
        colors={[base, tint(base, -0.2), tint(base, -0.4)]}
        glows={[{ x: 100, y: 0, radius: 55, color: '#FFFFFF', opacity: 0.12 }]}
      />
      <GlassSheen />
      <View style={styles.topRow}>
        <View style={styles.glassIcon}>
          <Icon size={20} color={styles.onColor.color} strokeWidth={2.2} />
        </View>
        {onEdit && (
          <TouchableOpacity
            testID={editTestID}
            accessibilityRole="button"
            accessibilityLabel={editLabel}
            hitSlop={WIDGET_HIT_SLOP}
            style={styles.editButton}
            onPress={onEdit}
          >
            <PencilLine size={14} color={styles.onColor.color} />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.textBlock}>
        <AppText style={styles.title} numberOfLines={2}>
          {title}
        </AppText>
        {subtitle.trim() !== title.trim() && (
          <AppText style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </AppText>
        )}
      </View>
      <View style={styles.runBadge}>
        <ArrowRight size={14} color={styles.onColor.color} strokeWidth={2.4} />
      </View>
    </PressableScale>
  );
};

export interface EmptyTaskWidgetProps {
  title: string;
  hint: string;
  action: string;
  color: string;
  onPress: () => void;
}

/** Promotional widget shown before the first quick task exists. */
export const EmptyTaskWidget: React.FC<EmptyTaskWidgetProps> = ({
  title,
  hint,
  action,
  color,
  onPress,
}) => {
  const base = useMemo(() => vividBase(color), [color]);
  const styles = useMemo(() => createWidgetStyles(base), [base]);
  return (
    <PressableScale
      accessibilityLabel={action}
      onPress={onPress}
      style={styles.emptyWidget}
    >
      <GradientSurface
        colors={[base, tint(base, -0.25), tint(base, -0.45)]}
        glows={[{ x: 100, y: 0, radius: 55, color: '#FFFFFF', opacity: 0.12 }]}
      />
      <GlassSheen />
      <View style={styles.glassIcon}>
        <Sparkles size={20} color={styles.onColor.color} />
      </View>
      <AppText style={styles.emptyTitle}>{title}</AppText>
      <AppText style={styles.emptyHint}>{hint}</AppText>
      <View style={styles.emptyAction}>
        <AppText style={styles.emptyActionText}>{action}</AppText>
        <ArrowRight size={14} color={styles.emptyActionText.color} />
      </View>
    </PressableScale>
  );
};
