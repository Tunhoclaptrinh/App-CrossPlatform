import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { AppListItem, AppSwitch } from '@/components';
import { SoftIcon } from '@/screens/EveSenseShared';

export interface SwitchRowProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  testID?: string;
  /** Set by the surrounding AppListGroup. */
  showDivider?: boolean;
}

/** One setting of the task: icon, plain explanation and its switch. */
export const SwitchRow: React.FC<SwitchRowProps> = ({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  disabled,
  testID,
  showDivider,
}) => (
  <AppListItem
    title={title}
    subtitle={subtitle}
    numberOfLinesTitle={2}
    numberOfLinesSubtitle={4}
    showDivider={showDivider}
    leading={<SoftIcon icon={icon} />}
    trailing={
      <AppSwitch
        testID={testID}
        accessibilityLabel={title}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
      />
    }
  />
);
