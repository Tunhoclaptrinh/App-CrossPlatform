import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppListGroup, AppListItem, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { SoftIcon } from './SoftIcon';
import { createSectionStyles } from './sectionStyles';

/** Small heading above a group on the sub-screens. */
export const SectionLabel: React.FC<{ children: string }> = ({ children }) => {
  const { theme } = useThemeMode();
  const styles = useMemo(() => createSectionStyles(theme), [theme]);
  return (
    <AppText accessibilityRole="header" style={styles.label}>
      {children}
    </AppText>
  );
};

/** A row that reveals a larger panel, so technical blocks stay one line until asked for. */
export const Disclosure: React.FC<{
  testID: string;
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ testID, icon, title, subtitle, children }) => {
  const { theme } = useThemeMode();
  const styles = useMemo(() => createSectionStyles(theme), [theme]);
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={styles.disclosure}>
      <AppListGroup surface="theme" style={styles.group}>
        <AppListItem
          testID={testID}
          title={title}
          subtitle={subtitle}
          numberOfLinesSubtitle={2}
          showDivider={false}
          showChevron={false}
          leading={<SoftIcon icon={icon} />}
          trailing={<Chevron size={18} color={theme.textSecondary} />}
          onPress={() => setOpen(value => !value)}
        />
      </AppListGroup>
      {open ? children : null}
    </View>
  );
};
