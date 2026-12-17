import React from 'react';
import { Image, TouchableOpacity, View } from 'react-native';
import { Crop, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import type { ImageAttachment } from '@/services/evesense/media';
import { IconButton } from './parts';
import type { ChatStyles } from './styles';

export interface PhotoCardProps {
  styles: ChatStyles;
  attachment: ImageAttachment;
  /** Changes whenever a new image replaces the old one, so a stale load result is ignored. */
  previewKey: number;
  ready: boolean;
  error: boolean;
  /** Opening the full-screen viewer is blocked while sending or handling other media. */
  viewDisabled: boolean;
  editDisabled: boolean;
  removeDisabled: boolean;
  onOpen: () => void;
  onLoad: (key: number) => void;
  onError: (key: number) => void;
  onEdit: () => void;
  onRemove: () => void;
}

/** Approximate decoded size of a base64 payload, in KB. */
export const base64Kilobytes = (base64: string) => Math.ceil((base64.length * 3) / 4 / 1024);

/** The attached photo: preview, read state, size, and edit/remove actions. */
export const PhotoCard: React.FC<PhotoCardProps> = ({
  styles,
  attachment,
  previewKey,
  ready,
  error,
  viewDisabled,
  editDisabled,
  removeDisabled,
  onOpen,
  onLoad,
  onError,
  onEdit,
  onRemove,
}) => {
  const { t } = useTranslation();
  const status = error ? 'evesense.router.imageUnreadable' : ready ? 'evesense.router.imageAttached' : 'evesense.router.imageChecking';
  return (
    <View style={styles.photoCard}>
      <TouchableOpacity
        testID="open-photo-viewer"
        accessibilityRole="button"
        accessibilityLabel={t('evesense.photoViewer.open')}
        disabled={viewDisabled}
        onPress={onOpen}
      >
        <Image
          key={previewKey}
          source={{ uri: attachment.uri }}
          style={styles.photo}
          accessibilityLabel={t('evesense.router.attachmentPreview')}
          onLoad={() => onLoad(previewKey)}
          onError={() => onError(previewKey)}
        />
      </TouchableOpacity>
      <View style={styles.between}>
        <View style={styles.flex}>
          <AppText style={styles.strong}>{t(status)}</AppText>
          <AppText style={styles.muted}>
            {attachment.mimeType === 'image/png' ? 'PNG' : 'JPEG'} · {base64Kilobytes(attachment.base64)} KB
          </AppText>
        </View>
        <IconButton styles={styles} icon={Crop} testID="edit-photo" label={t('evesense.chat.photo.title')} disabled={editDisabled} onPress={onEdit} />
        <IconButton styles={styles} icon={X} testID="remove-attachment" label={t('evesense.router.removeAttachment')} disabled={removeDisabled} onPress={onRemove} />
      </View>
    </View>
  );
};
