import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppBottomSheet, AppButton, AppInput, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { useThemeMode } from '@/hooks';
import type { BlueprintSource } from '@/services/evesense/workflows/blueprints';
import { fillPlaceholders } from '@/services/evesense/workflows/sanitizeBlueprint';
import { useSolidSheetStyle } from './solidSheet';
import { fillValuesStyles as styles } from './fillValuesStyles';

export interface FillValuesSheetProps {
  names: string[];
  source: BlueprintSource;
  onCopy: (filled: BlueprintSource) => Promise<void>;
  onSave: (filled: BlueprintSource) => Promise<void>;
  onClose: () => void;
}

/** Types the private values into a copy of a template. Nothing typed here is stored. */
export const FillValuesSheet: React.FC<FillValuesSheetProps> = ({ names, source, onCopy, onSave, onClose }) => {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const solid = useSolidSheetStyle();
  const [values, setValues] = useState<Record<string, string>>({});
  const ready = names.some(name => values[name]?.trim());
  const label = (name: string) => {
    const index = /_(\d+)$/.exec(name)?.[1];
    const base = index ? name.slice(0, -index.length - 1) : name;
    const key = `evesense.workflowTemplates.fields.${base}`;
    const known = i18n.exists(key) ? t(key) : base;
    return index ? `${known} ${index}` : known;
  };
  const run = async (action: (filled: BlueprintSource) => Promise<void>) => {
    await action({ file: source.file, text: fillPlaceholders(source.text, values) });
    onClose();
  };
  return (
    <AppBottomSheet visible onClose={onClose} title={t('evesense.workflowTemplates.fill')} snapPoint="full" style={solid}>
      <View style={styles.body}>
        <AppText variant="caption" color={theme.textSecondary}>
          {t('evesense.workflowTemplates.fillHint')}
        </AppText>
        {names.map(name => (
          <AppInput
            key={name}
            testID={`fill-${name}`}
            variant="filled"
            contrast="high"
            label={label(name)}
            value={values[name] ?? ''}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={value => setValues(current => ({ ...current, [name]: value }))}
          />
        ))}
        <AppButton
          testID="copy-filled-template"
          title={t('evesense.workflowTemplates.copyFilled')}
          borderRadius={BorderRadius.pill}
          disabled={!ready}
          onPress={() => run(onCopy)}
        />
        <AppButton
          testID="save-filled-template"
          title={t('evesense.workflowTemplates.saveFilled')}
          variant="tonal"
          borderRadius={BorderRadius.pill}
          disabled={!ready}
          onPress={() => run(onSave)}
        />
      </View>
    </AppBottomSheet>
  );
};
