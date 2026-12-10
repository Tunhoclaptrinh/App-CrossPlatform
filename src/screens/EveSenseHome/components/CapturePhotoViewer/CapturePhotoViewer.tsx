import React, { useEffect, useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { Camera, ImagePlus, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { Palette } from '@/constants';
import { createStyles } from './styles';
import type { CapturePhotoViewerProps } from './types';

export function CapturePhotoViewer({
  uri,
  editable,
  onClose,
  onRetake,
  onReplace,
}: CapturePhotoViewerProps) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [error, setError] = useState(false);
  useEffect(() => setError(false), [uri]);
  return (
    <View
      style={styles.overlay}
      accessibilityViewIsModal
      onAccessibilityEscape={onClose}
      testID="photo-viewer"
    >
      <View style={styles.header}>
        <View style={styles.title}>
          <AppText style={styles.heading}>
            {t('evesense.photoViewer.title')}
          </AppText>
          <AppText variant="caption" style={styles.caption}>
            {t('evesense.photoViewer.description')}
          </AppText>
        </View>
        <AppButton
          testID="close-photo-viewer"
          variant="ghost"
          size="sm"
          style={styles.close}
          accessibilityLabel={t('evesense.photoViewer.close')}
          leftIcon={<X size={22} color={Palette.white} />}
          onPress={onClose}
        />
      </View>
      {error ? (
        <View style={styles.error}>
          <AppText accessibilityRole="alert" style={styles.heading}>
            {t('evesense.router.imageUnreadable')}
          </AppText>
        </View>
      ) : (
        <Image
          source={{ uri }}
          style={styles.image}
          resizeMode="contain"
          accessibilityLabel={t('evesense.router.attachmentPreview')}
          onError={() => setError(true)}
        />
      )}
      {editable && (
        <View style={styles.actions}>
          <AppButton
            testID="retake-photo"
            title={t('evesense.photoViewer.retake')}
            variant="outline"
            style={styles.action}
            textStyle={styles.heading}
            borderColor={Palette.slate[500]}
            leftIcon={<Camera size={18} color={Palette.white} />}
            onPress={onRetake}
          />
          <AppButton
            testID="replace-photo"
            title={t('evesense.photoViewer.replace')}
            variant="outline"
            style={styles.action}
            textStyle={styles.heading}
            borderColor={Palette.slate[500]}
            leftIcon={<ImagePlus size={18} color={Palette.white} />}
            onPress={onReplace}
          />
        </View>
      )}
    </View>
  );
}
