import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppCard, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { TemplateThumb } from '@/screens/TemplateLibrary/components/TemplateThumb/TemplateThumb';
import { templatePresentation, CATEGORY_COLORS } from '@/screens/TemplateLibrary/presentation';
import type { EveSenseTemplate } from '@/types/evesense';
import { createFlowStyles } from './styles';

/** The template's real path, step by step: phone, webhook, AI, checks, result. */
export const TemplateFlow: React.FC<{ template: EveSenseTemplate }> = ({ template }) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const { Icon, category } = templatePresentation(template.id);
  const color = CATEGORY_COLORS[category] ?? theme.primary;
  const styles = useMemo(() => createFlowStyles(theme, color), [theme, color]);
  const onDevice = template.handler === 'calendarEditor';
  const text = (key: string) => t(`evesense.templates.${template.id}.${key}`, { defaultValue: '' });
  const inputs = template.requiredInputs.map(input => t(`evesense.inputs.${input}`)).join(' · ');
  const rule = onDevice ? '' : text('rule');

  const steps = onDevice
    ? ['capture', 'review', 'calendar', 'save'].map(key => ({
        key,
        detail: key === 'capture' ? inputs : t(`evesense.flow.${key}.detail`),
      }))
    : [
        { key: 'capture', detail: inputs },
        { key: 'review', detail: t('evesense.flow.review.detail') },
        { key: 'webhook', detail: t('evesense.flow.webhook.detail') },
        { key: 'ai', detail: t('evesense.flow.ai.detail', { fields: text('fields') }) },
        { key: 'check', detail: [t('evesense.flow.check.detail', { fields: text('check') }), rule].filter(Boolean).join(' ') },
        { key: 'result', detail: t('evesense.flow.result.detail') },
      ];

  return (
    <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
      <TemplateThumb icon={Icon} color={color} input={template.requiredInputs[0]} onDevice={onDevice} large />
      <View testID="template-flow">
        {steps.map((step, index) => (
          <View key={step.key} style={styles.step} accessible>
            <View style={styles.rail}>
              <View style={styles.dot}>
                <AppText style={styles.dotText}>{index + 1}</AppText>
              </View>
              {index < steps.length - 1 && <View style={styles.line} />}
            </View>
            <View style={styles.body}>
              <AppText style={styles.title}>{t(`evesense.flow.${step.key}.title`)}</AppText>
              <AppText style={styles.detail}>{step.detail}</AppText>
            </View>
          </View>
        ))}
      </View>
    </AppCard>
  );
};
