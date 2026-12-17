import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { ChevronUp, History, LockKeyhole, Pencil, Plus, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { IconButton } from './parts';
import type { ChatStyles } from './styles';

export interface ComposerStatusProps {
  styles: ChatStyles;
  /** Name of the workflow field that still needs fixing, if any. */
  invalidField?: string;
  completed: boolean;
  notice: string;
  mediaError?: string;
  /** Picking a photo, listening or preparing audio; shown as a live status line. */
  mediaStatus?: string;
  recording: boolean;
  holding: boolean;
  editing: boolean;
  editLocked: boolean;
  onCancelEdit: () => void;
  /** Slash-command suggestions, rendered by the caller when the user types "/". */
  slashMenu?: React.ReactNode;
  onOpenActivity?: () => void;
  onNewCapture?: () => void;
}

/** Everything that sits above the input: validation, notices, recording hints, edit bar and follow-up links. */
export const ComposerStatus: React.FC<ComposerStatusProps> = ({
  styles,
  invalidField,
  completed,
  notice,
  mediaError,
  mediaStatus,
  recording,
  holding,
  editing,
  editLocked,
  onCancelEdit,
  slashMenu,
  onOpenActivity,
  onNewCapture,
}) => {
  const { t } = useTranslation();
  return (
    <>
      {invalidField && !completed ? (
        <AppText testID="workflow-validation" accessibilityRole="alert" style={styles.error}>
          {t('evesense.chat.workflow.fixField', { field: invalidField })}
        </AppText>
      ) : null}
      {notice ? <AppText accessibilityLiveRegion="polite" style={styles.notice}>{notice}</AppText> : null}
      {mediaError ? (
        <AppText accessibilityRole="alert" testID="capture-error" style={styles.error}>{mediaError}</AppText>
      ) : null}
      {mediaStatus ? (
        <AppText accessibilityLiveRegion="polite" testID="capture-status" style={styles.notice}>{mediaStatus}</AppText>
      ) : null}
      {recording && holding && (
        <View style={styles.lockHint} importantForAccessibility="no-hide-descendants">
          <LockKeyhole size={17} color={styles.accent} />
          <ChevronUp size={17} color={styles.accent} />
        </View>
      )}
      {recording && <AppText style={styles.notice}>{t(holding ? 'evesense.chat.holdHint' : 'evesense.chat.lockedHint')}</AppText>}
      {editing && (
        <View style={styles.sendBar}>
          <Pencil size={15} color={styles.accent} />
          <AppText style={[styles.muted, styles.flex]}>{t('evesense.chatDraft.editing')}</AppText>
          <IconButton
            styles={styles}
            icon={X}
            testID="cancel-edit-message"
            label={t('evesense.chatDraft.cancelEdit')}
            disabled={editLocked}
            onPress={onCancelEdit}
          />
        </View>
      )}
      {slashMenu}
      {completed && (
        <View style={styles.linkRow}>
          {onOpenActivity && (
            <TouchableOpacity testID="reply-activity" accessibilityRole="button" style={styles.textAction} onPress={onOpenActivity}>
              <History size={15} color={styles.accent} />
              <AppText style={styles.link}>{t('evesense.chat.openActivity')}</AppText>
            </TouchableOpacity>
          )}
          {onNewCapture && (
            <TouchableOpacity testID="new-capture" accessibilityRole="button" style={styles.textAction} onPress={onNewCapture}>
              <Plus size={15} color={styles.accent} />
              <AppText style={styles.link}>{t('evesense.chat.newCapture')}</AppText>
            </TouchableOpacity>
          )}
        </View>
      )}
    </>
  );
};
