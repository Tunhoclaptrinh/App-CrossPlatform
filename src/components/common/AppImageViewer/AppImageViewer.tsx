import React from 'react';
import { Image, Modal, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ScreenWrapper } from '../ScreenWrapper';
import { AppButton } from '../AppButton';
import type { AppImageViewerProps } from './types';
import { styles } from './styles';

export function AppImageViewer({ imageUrl, onClose }: AppImageViewerProps) {
  const { t } = useTranslation();
  return (
    <Modal
      visible={!!imageUrl}
      onRequestClose={onClose}
      presentationStyle="fullScreen"
    >
      <ScreenWrapper disableMeshBackground>
        <View style={styles.container}>
          <AppButton
            title={t('common.close')}
            variant="outline"
            onPress={onClose}
          />
          {!!imageUrl && (
            <Image
              source={{ uri: imageUrl }}
              style={styles.image}
              resizeMode="contain"
              accessibilityLabel={t('messaging.image')}
            />
          )}
        </View>
      </ScreenWrapper>
    </Modal>
  );
}
