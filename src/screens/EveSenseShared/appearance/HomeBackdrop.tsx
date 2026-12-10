import React from 'react';
import { Image, View } from 'react-native';
import { useAppStore } from '@/hooks';
import type { HomeScene } from '@/types/appearance';
import { SceneBackdrop } from './SceneBackdrop';
import { styles } from './styles';

/** The banner art: the user's own photo when set, otherwise the painted scene. */
export const HomeBackdrop: React.FC<{ scene: HomeScene; isDark: boolean }> = ({ scene, isDark }) => {
  const photo = useAppStore(state => state.homeAppearance.bannerUri);
  if (!photo) return scene === 'none' ? null : <SceneBackdrop scene={scene} isDark={isDark} />;
  return (
    <View pointerEvents="none" style={styles.fill}>
      <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />
      {/* Keeps the copy on top readable whatever the photo looks like. */}
      <View style={[styles.fill, isDark ? styles.shadeDark : styles.shadeLight]} />
    </View>
  );
};
