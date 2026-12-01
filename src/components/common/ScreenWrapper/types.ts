import React from 'react';
import { ViewStyle, StyleProp, Insets } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { SafeAreaViewProps } from 'react-native-safe-area-context';

import type { IndicatorMode, IndicatorInsets } from '../AppScrollView/types';

export type ScreenScrollViewRef = ScrollViewInstance;

export interface ScreenWrapperProps extends SafeAreaViewProps {
  children: React.ReactNode;
  /** Fixed slots outside the scrollable body. Header owns its top safe area. */
  header?: React.ReactNode;
  /**
   * Opt-in: float the header over the content like the bottom nav instead of
   * stacking it above the scroll view. Content scrolls visibly underneath and
   * around the header pill (no clipping line) and gets top padding equal to the
   * header height; only the status bar gets a light fade for legibility.
   * Default `false` keeps the classic stacked layout.
   */
  floatingHeader?: boolean;
  /**
   * Floating header only: draw the status-bar fade behind the header. Turn off
   * when the header is itself a full-width bar that already covers the status
   * bar (e.g. a glass `standard` header). Default `true`.
   */
  headerScrim?: boolean;
  footer?: React.ReactNode;
  scrollable?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  disableKeyboardDismiss?: boolean;
  backgroundColor?: string;
  disableMeshBackground?: boolean;
  showsScrollIndicator?: boolean;
  nestedScrollEnabled?: boolean;
  scrollRef?: React.Ref<ScrollViewInstance>;
  indicatorMode?: IndicatorMode;
  indicatorThickness?: number;
  indicatorLength?: number;
  minIndicatorLength?: number;
  maxIndicatorLength?: number;
  indicatorColor?: string;
  indicatorInsets?: IndicatorInsets;
  idleOpacity?: number;
  activeOpacity?: number;
  showTrack?: boolean;
  draggableIndicator?: boolean;
  dragHitSlop?: Insets | number;
  enableGrabFeedback?: boolean;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

