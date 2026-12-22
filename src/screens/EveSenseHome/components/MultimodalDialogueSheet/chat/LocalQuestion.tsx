import React from 'react';
import { ActivityIndicator, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { Chip } from './parts';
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
}> = ({ styles, text, options, answer, disabled, onPick }) => (
  <View style={styles.turn} testID="local-question">
    <View accessibilityLiveRegion="polite" style={styles.reply}>
      <AppText selectable style={styles.replyText}>{text}</AppText>
    </View>
    {answer ? (
      <View style={styles.mine} testID="local-answer">
        <AppText selectable style={styles.mineText}>{answer}</AppText>
      </View>
    ) : options.length ? (
      <View style={styles.wrapRow}>
        {options.map((option, index) => (
          <Chip
            key={`${option}-${index}`}
            styles={styles}
            testID={`local-suggestion-${index}`}
            label={option}
            disabled={disabled}
            onPress={() => onPick(index)}
          />
        ))}
      </View>
    ) : null}
  </View>
);

/** Shown only while the on-device model is reading the capture. */
export const AnalyzingStatus: React.FC<{ styles: ChatStyles; onCancel: () => void }> = ({ styles, onCancel }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.linkRow} testID="preprocess-analyzing" accessibilityLiveRegion="polite">
      <View style={styles.typing}>
        <ActivityIndicator size="small" color={styles.accent} />
        <AppText style={styles.notice}>{t('evesense.preprocess.analyzing')}</AppText>
      </View>
      <TouchableOpacity
        testID="preprocess-cancel"
        accessibilityRole="button"
        style={styles.textAction}
        onPress={onCancel}
      >
        <AppText style={styles.link}>{t('evesense.preprocess.cancel')}</AppText>
      </TouchableOpacity>
    </View>
  );
};
