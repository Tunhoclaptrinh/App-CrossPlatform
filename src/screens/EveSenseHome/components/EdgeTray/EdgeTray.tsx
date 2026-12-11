import React, { useMemo, useState } from 'react';
import { Modal, PanResponder, Pressable, View } from 'react-native';
import { SlidersHorizontal, type LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
import { createEdgeStyles } from './styles';

export interface EdgeTrayItem {
  id: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
}

export interface EdgeTrayProps {
  items: EdgeTrayItem[];
  handleLabel: string;
  closeLabel: string;
  manageLabel: string;
  /** Opens where the tray is set up. */
  onManage: () => void;
}

/** Handle on the right edge: tap or drag left to open the quick actions. */
export const EdgeTray: React.FC<EdgeTrayProps> = ({ items, handleLabel, closeLabel, manageLabel, onManage }) => {
  const { theme, isDark, radiusTokens, reduceMotion } = useThemeMode();
  const [open, setOpen] = useState(false);
  const styles = useMemo(() => createEdgeStyles(theme, isDark, radiusTokens), [theme, isDark, radiusTokens]);
  const drag = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) => gesture.dx < -8,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => setOpen(true),
      }),
    [],
  );

  return (
    <>
      <View style={styles.anchor} {...drag.panHandlers}>
        <Pressable
          testID="edge-handle"
          accessibilityRole="button"
          accessibilityLabel={handleLabel}
          hitSlop={styles.hitSlop}
          onPress={() => setOpen(true)}
          style={styles.handle}
        >
          <View style={styles.grip} />
        </Pressable>
      </View>
      <Modal visible={open} transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel={closeLabel} style={styles.veil} onPress={() => setOpen(false)} />
        <View style={styles.tray} pointerEvents="box-none">
          <View style={styles.panel}>
            {items.map(item => (
              <PressableScale
                key={item.id}
                testID={`edge-${item.id}`}
                accessibilityLabel={item.label}
                onPress={() => {
                  setOpen(false);
                  item.onPress();
                }}
                style={styles.item}
              >
                <View style={styles.itemIcon}>
                  <item.icon size={22} color={theme.primary} />
                </View>
                <AppText style={styles.itemLabel} numberOfLines={2}>{item.label}</AppText>
              </PressableScale>
            ))}
            <PressableScale
              testID="edge-manage"
              accessibilityLabel={manageLabel}
              onPress={() => {
                setOpen(false);
                onManage();
              }}
              style={styles.manage}
            >
              <SlidersHorizontal size={18} color={theme.textSecondary} />
            </PressableScale>
          </View>
        </View>
      </Modal>
    </>
  );
};
