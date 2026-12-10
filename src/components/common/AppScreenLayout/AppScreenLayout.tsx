import React from 'react';
import { View } from 'react-native';
import { useAppStore } from '@/hooks/useAppStore';
import { useThemeMode } from '@/hooks/useThemeMode';
import { AppHeader } from '../AppHeader';
import { ScreenWrapper } from '../ScreenWrapper';
import { resolveSurfaceColors } from '../surfaceUtils';
import type { AppScreenLayoutProps } from './types';
import { createStyles } from './styles';
import { liquidSurface } from '@/constants/liquid';

export const AppScreenLayout = React.memo(function AppScreenLayoutComponent({
  header,
  footer,
  children,
  surface = 'theme',
  bottomInset = true,
  scrollable = true,
  contentContainerStyle,
  ...props
}: AppScreenLayoutProps) {
  const { theme, isDark, isLiquid } = useThemeMode();
  const colors = resolveSurfaceColors(theme, isDark, surface);
  const styles = createStyles(colors);
  // Floating screens get a slim, full-width frosted bar (Instagram/Telegram-like)
  // that reaches under the status bar, instead of a pill over a status fade.
  const isGlassBar = props.floatingHeader === true;
  // The user's header choice: the pill floats over the content, or sits above it.
  const preferFloating = useAppStore(state => state.headerFloating);
  const floatingPill = !isGlassBar && preferFloating;
  return (
    <ScreenWrapper
      {...props}
      floatingHeader={isGlassBar || floatingPill}
      scrollable={scrollable}
      disableMeshBackground={surface === 'solid'}
      backgroundColor={surface === 'solid' ? colors.background : undefined}
      edges={bottomInset ? ['left', 'right', 'bottom'] : ['left', 'right']}
      contentContainerStyle={[styles.content, contentContainerStyle]}
      headerScrim={!isGlassBar}
      header={
        <AppHeader
          titleAlign="left"
          variant={isGlassBar ? 'standard' : 'floating-pill'}
          actionStyle="capsule"
          backStyle="circle"
          {...(isGlassBar ? { glass: true, backgroundColor: 'transparent' } : null)}
          {...header}
          // Breathing room under the pill, kept while content scrolls past it.
          containerStyle={isGlassBar || floatingPill ? header?.containerStyle : { ...styles.headerGap, ...header?.containerStyle }}
        />
      }
      footer={
        footer != null && typeof footer !== 'boolean' ? (
          <View
            style={[
              styles.footer,
              isLiquid && surface === 'theme' && styles.footerLiquid,
              isLiquid && surface === 'theme' && liquidSurface(theme.primary, isDark, 'floating'),
            ]}
          >
            {footer}
          </View>
        ) : undefined
      }
    >
      {children}
    </ScreenWrapper>
  );
});
