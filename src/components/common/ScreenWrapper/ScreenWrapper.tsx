import React, { useCallback, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LayoutChangeEvent, ScrollViewInstance } from 'react-native';
import { useThemeMode } from '@/hooks/useThemeMode';
import { useAppStore } from '@/hooks/useAppStore';
import { AppleMeshBackground } from '../AppleMeshBackground';
import { AppScrollView } from '../AppScrollView';
import type { ScreenWrapperProps } from './types';
import { Colors } from '@/constants/colors';
import {
  styles,
  createBackgroundStyle,
  createTopPaddingStyle,
  FLOATING_HEADER_GAP,
} from './styles';
import { StatusBarScrim } from './StatusBarScrim';

const TOP_FADE = { start: 18, end: 0 };

export const ScreenWrapper = React.memo(React.forwardRef<ScrollViewInstance, ScreenWrapperProps>(({
  children,
  header,
  footer,
  floatingHeader = false,
  headerScrim = true,
  scrollable = false,
  contentContainerStyle,
  disableKeyboardDismiss = false,
  backgroundColor,
  style,
  edges = ['top', 'bottom', 'left', 'right'],
  showsScrollIndicator = true,
  nestedScrollEnabled = true,
  disableMeshBackground = false,
  scrollRef,
  indicatorMode,
  indicatorThickness,
  indicatorLength,
  minIndicatorLength,
  maxIndicatorLength,
  indicatorColor,
  indicatorInsets,
  idleOpacity,
  activeOpacity,
  showTrack,
  draggableIndicator,
  dragHitSlop,
  enableGrabFeedback,
  onDragStart,
  onDragEnd,
  ...props
}, ref) => {

  const { theme: themeColors, meshVariant, isDark } = useThemeMode();
  const safeInsets = useSafeAreaInsets();
  const { themeStyle } = useAppStore();
  const isGlass = themeStyle !== 'default';

  // In Apple Glass mode, background defaults to transparent with Dynamic Mesh underneath
  const shouldRenderMesh = isGlass && !disableMeshBackground;
  const defaultBg = shouldRenderMesh ? 'transparent' : themeColors.background;
  const resolvedBgColor = backgroundColor !== undefined ? backgroundColor : defaultBg;

  const resolvedScrollRef = (ref || scrollRef) as React.Ref<ScrollViewInstance> | undefined;

  // Floating header: measured so content and the scroll indicator start below it.
  const isFloating = floatingHeader && header != null;
  const [headerHeight, setHeaderHeight] = useState(0);
  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.height);
    setHeaderHeight(prev => (prev === next ? prev : next));
  }, []);
  const topOffset = isFloating ? headerHeight + FLOATING_HEADER_GAP : 0;
  const topPaddingStyle = isFloating ? createTopPaddingStyle(topOffset).padding : undefined;
  const scrimColor =
    resolvedBgColor !== 'transparent'
      ? resolvedBgColor
      : isDark
      ? Colors.dark.background
      : Colors.light.background;
  const baseIndicatorInsets = indicatorInsets ?? { top: 8, bottom: 8, right: 1.5 };
  const resolvedIndicatorInsets = isFloating
    ? { ...baseIndicatorInsets, top: (baseIndicatorInsets.top ?? 0) + topOffset }
    : baseIndicatorInsets;

  const content = scrollable ? (
    <AppScrollView
      ref={resolvedScrollRef}
      style={styles.scroll}
      contentContainerStyle={[styles.scrollContent, contentContainerStyle, topPaddingStyle]}
      keyboardShouldPersistTaps="handled"
      // Android, header above the content: a short dissolve instead of a hard
      // slice. A floating header needs none, content passes under its glass.
      fadingEdgeLength={isFloating ? undefined : TOP_FADE}
      indicatorVisible={showsScrollIndicator}
      indicatorMode={indicatorMode ?? (showsScrollIndicator ? 'faint-to-bright' : 'hidden')}
      indicatorThickness={indicatorThickness ?? 4.5}
      indicatorLength={indicatorLength}
      minIndicatorLength={minIndicatorLength ?? 52}
      maxIndicatorLength={maxIndicatorLength ?? 82}
      indicatorColor={indicatorColor}
      indicatorInsets={resolvedIndicatorInsets}
      idleOpacity={idleOpacity ?? 0.25}
      activeOpacity={activeOpacity ?? 0.90}
      showTrack={showTrack}
      nestedScrollEnabled={nestedScrollEnabled}
      draggableIndicator={draggableIndicator}
      dragHitSlop={dragHitSlop}
      enableGrabFeedback={enableGrabFeedback}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      {children}
    </AppScrollView>
  ) : (

    <View style={[styles.staticContent, contentContainerStyle, topPaddingStyle]}>{children}</View>
  );

  const wrappedWithKeyboard = disableKeyboardDismiss || scrollable ? (
    content
  ) : (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      {content}
    </TouchableWithoutFeedback>
  );

  return (
    <View style={styles.outerContainer}>
      {shouldRenderMesh && <AppleMeshBackground variant={meshVariant || 'minimal'} />}
      <SafeAreaView
        edges={edges}
        style={[styles.container, createBackgroundStyle(resolvedBgColor).background, style]}
        {...props}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoid}
        >
          {!isFloating && header}
          {wrappedWithKeyboard}
          {isFloating && (
            // Rendered after the content so it paints above it on Android too.
            <View pointerEvents="box-none" style={styles.floatingHeader}>
              {headerScrim && (
                <StatusBarScrim
                  color={scrimColor}
                  height={safeInsets.top + FLOATING_HEADER_GAP}
                  solid={!isGlass}
                />
              )}
              <View pointerEvents="box-none" onLayout={handleHeaderLayout}>{header}</View>
            </View>
          )}
          {footer}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}));

ScreenWrapper.displayName = 'ScreenWrapper';
