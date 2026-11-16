import React from 'react';
import { AppScreenLayout } from '@/components';
import type { AppScreenLayoutProps } from '@/components/common/AppScreenLayout/types';
import { useThemeMode } from '@/hooks';

/** Product composition of the base shell, inheriting the user's Theme Studio choices. */
export function ChatScreenLayout({ header, ...props }: AppScreenLayoutProps) {
  const { headerVariant, headerBackStyle, headerActionStyle, headerSize } =
    useThemeMode();
  return (
    <AppScreenLayout
      {...props}
      header={{
        variant: headerVariant,
        backStyle: headerBackStyle,
        actionStyle: headerActionStyle,
        size: headerSize,
        ...header,
      }}
    />
  );
}
