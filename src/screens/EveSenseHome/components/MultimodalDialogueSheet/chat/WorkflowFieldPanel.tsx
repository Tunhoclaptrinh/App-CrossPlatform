import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { fieldError, MAX_FIELD_VALUE, type WorkflowField } from '@/services/evesense/workflowFields';
import { Chip, Panel } from './parts';
import type { ChatStyles } from './styles';

export const WorkflowFieldPanel: React.FC<{
  styles: ChatStyles;
  field: WorkflowField;
  onSave: (field: WorkflowField) => void;
  onClose: () => void;
}> = ({ styles, field, onSave, onClose }) => {
  const { t } = useTranslation();
  const [value, setValue] = useState(field.value);
  const next = { ...field, value, edited: true };
  const error = fieldError(next);
  return (
    <Panel centered styles={styles} title={field.label} closeLabel={t('evesense.chat.close')} onClose={onClose} testID="workflow-field-panel">
      {field.required && <AppText style={styles.muted}>{t('evesense.chat.workflow.requiredHint')}</AppText>}
      {field.choices?.length ? (
        <View style={styles.wrapRow}>
          {field.choices.map((choice, index) => <Chip key={choice} styles={styles} testID={`workflow-choice-${index}`} label={choice} selected={value === choice} onPress={() => setValue(choice)} />)}
        </View>
      ) : field.kind === 'boolean' ? (
        <View style={styles.wrapRow}>
          {(['true', 'false'] as const).map(choice => <Chip key={choice} styles={styles} testID={`workflow-${choice}`} label={t(`evesense.chat.workflow.${choice}`)} selected={value === choice} onPress={() => setValue(choice)} />)}
        </View>
      ) : (
        <>
          {(field.kind === 'date' || field.kind === 'json') && <AppText style={styles.muted}>{t(`evesense.chat.workflow.${field.kind}Hint`)}</AppText>}
          <TextInput
            testID="workflow-field-value"
            accessibilityLabel={field.label}
            value={value}
            onChangeText={setValue}
            autoFocus
            keyboardType={field.kind === 'number' ? 'decimal-pad' : 'default'}
            multiline={field.kind === 'json' || field.kind === 'text'}
            maxLength={MAX_FIELD_VALUE}
            style={[styles.textField, (field.kind === 'json' || field.kind === 'text') && styles.multiline]}
            placeholder={field.label}
            placeholderTextColor={styles.placeholder}
          />
        </>
      )}
      {error && <AppText accessibilityRole="alert" style={styles.error}>{t(`evesense.chat.workflow.errors.${error}`)}</AppText>}
      <AppButton testID="workflow-field-save" title={t('evesense.chat.done')} borderRadius={BorderRadius.md} style={styles.primaryButton} disabled={Boolean(error)} onPress={() => onSave(next)} />
      {!field.required && value !== '' && <TextLinkButton testID="workflow-field-clear" title={t('evesense.chat.workflow.clear')} onPress={() => setValue('')} />}
    </Panel>
  );
};
