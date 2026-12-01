import React from 'react';
import { View } from 'react-native';
import { useThemeMode } from '@/hooks/useThemeMode';
import { AppHeader } from '../AppHeader';
import { ScreenWrapper } from '../ScreenWrapper';
import { resolveSurfaceColors } from '../surfaceUtils';
import type { AppScreenLayoutProps } from './types';
import { createStyles } from './styles';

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
  const { theme, isDark } = useThemeMode();
  const colors = resolveSurfaceColors(theme, isDark, surface);
  const styles = createStyles(colors);
  // Floating screens get a slim, full-width frosted bar (Instagram/Telegram-like)
  // that reaches under the status bar, instead of a pill over a status fade.
  const isGlassBar = props.floatingHeader === true;
  return (
    <ScreenWrapper
      {...props}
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
        />
      }
      footer={
        footer != null && typeof footer !== 'boolean' ? (
          <View style={styles.footer}>{footer}</View>
        ) : undefined
      }
    >
      {children}
    </ScreenWrapper>
  );
});
