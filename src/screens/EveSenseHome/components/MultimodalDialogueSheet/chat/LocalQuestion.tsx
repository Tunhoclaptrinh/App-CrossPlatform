import React from 'react';
import { ActivityIndicator, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { HitSlop } from '@/constants';
import { Chip, bubbleText } from './parts';
import type { ChatStyles } from './styles';

/** A question asked on the phone before sending, with short answers to tap. */
export const LocalQuestion: React.FC<{
  styles: ChatStyles;
  text: string;
  options: string[];
  /** What the user picked; once set, the choices are replaced by the answer. */
  answer?: string;
  disabled?: boolean;
  onPick: (index: number) => void;
  testID?: string;
  optionTestID?: string;
}> = ({ styles, text, options, answer, disabled, onPick, testID = 'local-question', optionTestID = 'local-suggestion' }) => (
  <View style={styles.turn} testID={testID}>
    <View accessibilityLiveRegion="polite" style={styles.reply}>
      <AppText selectable style={styles.replyText}>{text}</AppText>
    </View>
    {answer ? (
      <View style={styles.mine} testID="local-answer">
        <AppText selectable style={styles.mineText}>{bubbleText(answer)}</AppText>
      </View>
    ) : options.length ? (
      <View style={styles.wrapRow}>
        {options.map((option, index) => (
          <Chip
            key={`${option}-${index}`}
            styles={styles}
            testID={`${optionTestID}-${index}`}
            label={option}
            disabled={disabled}
            onPress={() => onPick(index)}
          />
        ))}
      </View>
    ) : null}
  </View>
);

/** Shown only while the on-device model (or the cloud router) is reading the capture. */
export const AnalyzingStatus: React.FC<{ styles: ChatStyles; onCancel: () => void; label?: string; testID?: string; cancelTestID?: string }> = ({
  styles, onCancel, label, testID = 'preprocess-analyzing', cancelTestID = 'preprocess-cancel',
}) => {
  const { t } = useTranslation();
  return (
    <View style={styles.linkRow} testID={testID} accessibilityLiveRegion="polite">
      <View style={styles.typing}>
        <ActivityIndicator size="small" color={styles.accent} />
        <AppText style={styles.notice}>{label ?? t('evesense.preprocess.analyzing')}</AppText>
      </View>
      <TouchableOpacity
        testID={cancelTestID}
        accessibilityRole="button"
        style={styles.textAction}
        onPress={onCancel}
      >
        <AppText style={styles.link}>{t('evesense.preprocess.cancel')}</AppText>
      </TouchableOpacity>
    </View>
  );
};

/** The task the cloud router picked, where it goes, and a way to change it. */
export const RouterPickedLine: React.FC<{ styles: ChatStyles; text: string; disabled?: boolean; onChange: () => void }> = ({
  styles, text, disabled, onChange,
}) => {
  const { t } = useTranslation();
  return (
    <View style={styles.pickedRow} testID="cloud-router-picked" accessibilityLiveRegion="polite">
      <AppText style={styles.pickedText} numberOfLines={1}>{text}</AppText>
      <TouchableOpacity
        testID="cloud-router-change"
        accessibilityRole="button"
        hitSlop={HitSlop.sm}
        disabled={disabled}
        onPress={onChange}
      >
        <AppText style={styles.pickedLink}>{t('evesense.cloudRouter.change')}</AppText>
      </TouchableOpacity>
    </View>
  );
};
