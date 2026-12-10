import React, { useMemo } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { AppButton } from '@/components';
import { useThemeMode } from '@/hooks';
import { createTextLinkStyles } from './textLinkStyles';

export interface TextLinkButtonProps {
  title: string;
  onPress: () => void;
  icon?: LucideIcon;
  /** Icon after the title (e.g. a chevron for "see all"). */
  trailingIcon?: LucideIcon;
  testID?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  loading?: boolean;
}

/**
 * Quiet section action ("Thêm", "Xem tất cả", "Gửi tất cả"): accent text with an
 * optional icon, no fill or border, so it never competes with the section title.
 */
export const TextLinkButton: React.FC<TextLinkButtonProps> = ({
  title,
  onPress,
  icon: Icon,
  trailingIcon: TrailingIcon,
  testID,
  accessibilityLabel,
  disabled,
  loading,
}) => {
  const { theme } = useThemeMode();
  const styles = useMemo(() => createTextLinkStyles(theme), [theme]);
  const color = styles.text.color;
  return (
    <AppButton
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? title}
      title={title}
      variant="ghost"
      size="sm"
      disabled={disabled}
      loading={loading}
      style={styles.button}
      textStyle={styles.text}
      leftIcon={Icon ? <Icon size={15} color={color} strokeWidth={2.4} /> : undefined}
      rightIcon={TrailingIcon ? <TrailingIcon size={15} color={color} strokeWidth={2.4} /> : undefined}
      onPress={onPress}
    />
  );
};
