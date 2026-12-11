import React, { useEffect, useMemo, useRef } from 'react';
import { PanResponder, View } from 'react-native';
import type { ChatStyles } from './styles';
import { Mic, Square } from 'lucide-react-native';

const HOLD_MS = 300;
const LOCK_DISTANCE = 56;
const CANCEL_DISTANCE = 70;

export interface MicButtonProps {
  styles: ChatStyles;
  testID: string;
  accessibilityLabel: string;
  disabled?: boolean;
  active: boolean;
  /** Tap: speech to text (or stop what is running). */
  onPress: () => void;
  /** Hold: record audio. */
  onLongPress: () => void;
  onHoldRelease: () => void;
  onHoldCancel: () => void;
  /** Slid up while holding: the recording continues hands-free. */
  onLock?: () => void;
}

/** One mic: tap to dictate, hold to record, slide up to lock, slide left to drop. */
export const MicButton: React.FC<MicButtonProps> = props => {
  const { styles, testID, accessibilityLabel, disabled, active, onPress, onLongPress } = props;
  const latest = useRef(props);
  latest.current = props;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latest.current.disabled,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          held.current = false;
          if (latest.current.active) return;
          timer.current = setTimeout(() => {
            held.current = true;
            latest.current.onLongPress();
          }, HOLD_MS);
        },
        onPanResponderRelease: (_, gesture) => {
          clearTimeout(timer.current);
          if (!held.current) latest.current.onPress();
          else if (gesture.dy < -LOCK_DISTANCE) latest.current.onLock?.(); // keep recording
          else if (gesture.dx < -CANCEL_DISTANCE) latest.current.onHoldCancel();
          else latest.current.onHoldRelease();
          held.current = false;
        },
        // A system dialog (first permission request) may take the touch: the
        // recording then stays on until the user taps stop.
        onPanResponderTerminate: () => {
          clearTimeout(timer.current);
          held.current = false;
        },
      }),
    [],
  );
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      accessibilityActions={[{ name: 'activate' }, { name: 'longpress' }]}
      onAccessibilityAction={event => (event.nativeEvent.actionName === 'longpress' ? onLongPress() : onPress())}
      style={[styles.iconButton, styles.iconSolid, disabled && styles.disabled]}
      {...responder.panHandlers}
    >
      {active ? <Square size={18} color={styles.onPrimary} /> : <Mic size={20} color={styles.onPrimary} />}
    </View>
  );
};
