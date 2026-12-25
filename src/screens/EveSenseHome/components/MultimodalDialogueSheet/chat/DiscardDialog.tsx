import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { FileText } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { useThemeMode } from '@/hooks';
import { createDiscardDialogStyles } from './discardDialogStyles';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';

export interface DiscardDialogProps {
  recording: boolean;
  canSave: boolean;
  /** Files or recordings are attached; a saved draft keeps only text, fields and the photo. */
  filesNotKept?: boolean;
  disabled: boolean;
  error?: string;
  onKeep: () => void;
  onSave: () => void;
  onDiscard: () => void;
}

/** Centered confirmation before closing an unsent draft or active recording. */
export const DiscardDialog: React.FC<DiscardDialogProps> = ({
  recording,
  canSave,
  filesNotKept = false,
  disabled,
  error,
  onKeep,
  onSave,
  onDiscard,
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const dialogStyles = useMemo(() => createDiscardDialogStyles(theme, isDark), [theme, isDark]);

  const title = t(
    recording
      ? 'evesense.chatDraft.discardRecordingTitle'
      : canSave
      ? 'evesense.chatDraft.discardTitle'
      : 'evesense.chatDraft.discardUnsavableTitle',
  );
  const description = t(
    recording
      ? 'evesense.chatDraft.discardWhileRecording'
      : canSave
      ? 'evesense.chatDraft.discardDescription'
      : 'evesense.chatDraft.discardUnsavableDescription',
  );
  const keepLabel = t(recording ? 'evesense.chatDraft.keepRecording' : 'evesense.chatDraft.keepEditing');
  const discardLabel = t(recording ? 'evesense.chatDraft.stopAndDiscard' : 'evesense.chatDraft.discard');

  return (
    <View style={dialogStyles.overlay} testID="discard-draft-notice" accessibilityViewIsModal>
      <Pressable
        testID="discard-draft-backdrop"
        accessibilityRole="button"
        accessibilityLabel={keepLabel}
        disabled={disabled}
        onPress={onKeep}
        style={dialogStyles.veil}
      />
      <View style={dialogStyles.card}>
        <View style={dialogStyles.iconCircle} importantForAccessibility="no-hide-descendants">
          <FileText size={24} color={dialogStyles.accent} />
        </View>
        <AppText style={dialogStyles.title} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {title}
        </AppText>
        <AppText style={dialogStyles.description}>{description}</AppText>
        {!recording && canSave && filesNotKept ? (
          <AppText testID="draft-files-not-kept" style={dialogStyles.description}>
            {t('evesense.chatDraft.filesNotSaved')}
          </AppText>
        ) : null}
        {error ? (
          <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" style={dialogStyles.error}>
            {error}
          </AppText>
        ) : null}
        <View style={dialogStyles.actions}>
          {!recording && canSave ? (
            <>
              <AppButton
                testID="save-capture-draft"
                title={t('evesense.chat.saveDraft')}
                variant="primary"
                borderRadius={BorderRadius.md}
                fullWidth
                style={dialogStyles.button}
                disabled={disabled}
                onPress={onSave}
              />
              <TextLinkButton
                testID="keep-capture-draft"
                title={keepLabel}
                disabled={disabled}
                onPress={onKeep}
              />
            </>
          ) : (
            <AppButton
              testID="keep-capture-draft"
              title={keepLabel}
              variant="primary"
              borderRadius={BorderRadius.md}
              fullWidth
              style={dialogStyles.button}
              disabled={disabled}
              onPress={onKeep}
            />
          )}
          <AppButton
            testID="discard-capture-draft"
            title={discardLabel}
            variant="ghost"
            borderRadius={BorderRadius.md}
            shadow="none"
            fullWidth
            style={dialogStyles.button}
            textStyle={dialogStyles.dangerText}
            disabled={disabled}
            onPress={onDiscard}
          />
        </View>
      </View>
    </View>
  );
};
