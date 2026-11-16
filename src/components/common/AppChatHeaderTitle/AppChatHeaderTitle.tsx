import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useThemeMode } from '@/hooks/useThemeMode';
import { AppAvatar } from '../AppAvatar';
import { AppText } from '../AppText';
import { AppTypingIndicator } from '../AppTypingIndicator';
import type { AppChatHeaderTitleProps } from './types';
import { createChatHeaderTitleStyles } from './styles';

/** Avatar + name + live status line (green dot / typing) for conversation headers. */
export function AppChatHeaderTitle({
  name,
  avatarUrl,
  online,
  typing = false,
  onlineLabel,
  offlineLabel,
  typingLabel,
}: AppChatHeaderTitleProps) {
  const { theme } = useThemeMode();
  const styles = useMemo(() => createChatHeaderTitleStyles(theme), [theme]);
  const status = online ? 'online' : 'offline';
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${name}, ${
        typing ? typingLabel : online ? onlineLabel : offlineLabel
      }`}
    >
      <AppAvatar
        name={name}
        source={avatarUrl}
        size="sm"
        status={online === undefined ? undefined : status}
      />
      <View style={styles.text}>
        <AppText variant="subtitle" numberOfLines={1}>
          {name}
        </AppText>
        {online !== undefined && (
          <View style={styles.status}>
            {typing ? (
              <>
                <AppTypingIndicator bubble={false} dotSize={4} />
                <AppText variant="caption" style={styles.accent}>
                  {typingLabel}
                </AppText>
              </>
            ) : (
              <AppText
                variant="caption"
                style={online ? styles.accent : styles.muted}
              >
                {online ? onlineLabel : offlineLabel}
              </AppText>
            )}
          </View>
        )}
      </View>
    </View>
  );
}
