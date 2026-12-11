import React, { useState } from 'react';
import { TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { formatVnd, parseAmountDigits, splitAmount } from '@/services/evesense/captureText';
import type { InferredIntent } from '@/types/evesense';
import { Chip, Panel } from './parts';
import type { ChatStyles } from './styles';
import { MAX_CAPTURE_FIELDS } from '@/services/evesense/workflowFields';

export type EditableField = 'type' | 'amount' | 'vendor' | 'category' | 'split' | 'custom';
export const MAX_CUSTOM_FIELDS = MAX_CAPTURE_FIELDS;

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'];
const CATEGORIES = ['food', 'travel', 'project', 'other'] as const;
const PEOPLE = [2, 3, 4, 5, 6];
const INTENTS: InferredIntent[] = ['auto', 'expense', 'inventory', 'calendar', 'incident'];

export const FieldPanel: React.FC<{
  styles: ChatStyles;
  field: EditableField;
  value: string;
  suggestion?: string;
  /** Amounts used often, offered under the keypad. */
  frequent?: string[];
  category?: string;
  onCategory?: (label: string) => void;
  /** The named field being edited; omitted when adding one. */
  custom?: { label: string; value: string };
  onCustom?: (field: { label: string; value: string } | null) => void;
  onSave: (value: string) => void;
  onSplit: (line: string) => void;
  onClose: () => void;
}> = ({
  styles, field, value, suggestion, frequent = [], category, onCategory, custom, onCustom, onSave, onSplit, onClose,
}) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(value);
  const [name, setName] = useState(custom?.label ?? '');
  const amount = parseAmountDigits(draft);
  const press = (key: string) =>
    setDraft(current => {
      const digits = current.replace(/\D/g, '');
      return (key === '⌫' ? digits.slice(0, -1) : `${digits}${key}`).replace(/^0+/, '').slice(0, 12);
    });

  return (
    <Panel centered styles={styles} title={t(`evesense.chat.fields.${field}`)} closeLabel={t('evesense.chat.close')} onClose={onClose}>
      {(field === 'amount' || field === 'split') && (
        <>
          <AppText testID="field-amount" style={styles.amount}>{amount ? formatVnd(amount) : '0 đ'}</AppText>
          {field === 'amount' && (suggestion || frequent.length > 0) ? (
            <View style={styles.wrapRow}>
              {suggestion ? (
                <Chip styles={styles} label={t('evesense.chat.readValue', { value: formatVnd(Number(suggestion)) })} onPress={() => setDraft(suggestion)} />
              ) : null}
              {frequent.map(item => (
                <Chip key={item} testID={`frequent-${item}`} styles={styles} label={t('evesense.chat.often', { value: formatVnd(Number(item)) })} onPress={() => setDraft(item)} />
              ))}
            </View>
          ) : null}
          {field === 'amount' && onCategory ? (
            <View style={styles.wrapRow}>
              {CATEGORIES.map(id => {
                const label = t(`evesense.chat.categories.${id}`);
                return <Chip key={id} testID={`amount-category-${id}`} styles={styles} label={label} selected={category === label} onPress={() => onCategory(label)} />;
              })}
            </View>
          ) : null}
          <View style={styles.keypad}>
            {KEYS.map(key => (
              <TouchableOpacity key={key} testID={`key-${key}`} accessibilityRole="button" style={styles.key} onPress={() => press(key)}>
                <AppText style={styles.keyText}>{key}</AppText>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
      {field === 'vendor' && (
        <TextInput
          testID="field-vendor"
          autoFocus
          value={draft}
          onChangeText={setDraft}
          maxLength={120}
          placeholder={t('evesense.chat.fields.vendor')}
          placeholderTextColor={styles.placeholder}
          style={styles.textField}
        />
      )}
      {field === 'type' && (
        <View style={styles.wrapRow}>
          {INTENTS.map(intent => (
            <Chip
              key={intent}
              testID={`field-type-${intent}`}
              styles={styles}
              label={t(intent === 'auto' ? 'evesense.router.auto' : `evesense.router.intents.${intent}`)}
              selected={value === intent}
              onPress={() => onSave(intent)}
            />
          ))}
        </View>
      )}
      {field === 'category' && (
        <View style={styles.wrapRow}>
          {CATEGORIES.map(id => {
            const label = t(`evesense.chat.categories.${id}`);
            return <Chip key={id} styles={styles} label={label} selected={draft === label} onPress={() => setDraft(label)} />;
          })}
        </View>
      )}
      {field === 'custom' && (
        <>
          <TextInput
            testID="custom-label"
            autoFocus={!custom}
            value={name}
            onChangeText={setName}
            maxLength={40}
            placeholder={t('evesense.chat.customName')}
            placeholderTextColor={styles.placeholder}
            style={styles.textField}
          />
          <TextInput
            testID="custom-value"
            autoFocus={Boolean(custom)}
            value={draft}
            onChangeText={setDraft}
            maxLength={200}
            placeholder={t('evesense.chat.customValue')}
            placeholderTextColor={styles.placeholder}
            style={styles.textField}
          />
          <AppButton
            testID="custom-save"
            borderRadius={BorderRadius.md}
            style={styles.primaryButton}
            title={t('evesense.chat.done')}
            disabled={!name.trim() || !draft.trim()}
            onPress={() => onCustom?.({ label: name.trim(), value: draft.trim() })}
          />
          {custom ? <TextLinkButton testID="custom-remove" title={t('evesense.chat.removeField')} onPress={() => onCustom?.(null)} /> : null}
        </>
      )}
      {field === 'split' ? (
        <View style={styles.wrapRow}>
          {PEOPLE.map(people => (
            <Chip
              key={people}
              testID={`split-${people}`}
              styles={styles}
              disabled={!amount}
              label={t('evesense.chat.splitInto', { people })}
              onPress={() =>
                amount &&
                onSplit(t('evesense.chat.splitLine', { total: formatVnd(amount), people, each: formatVnd(splitAmount(amount, people)) }))
              }
            />
          ))}
        </View>
      ) : field === 'type' || field === 'custom' ? null : (
        <AppButton testID="field-save" title={t('evesense.chat.done')} borderRadius={BorderRadius.md} style={styles.primaryButton} onPress={() => onSave(draft.trim())} />
      )}
    </Panel>
  );
};
