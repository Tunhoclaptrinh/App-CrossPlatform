import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { FEATURED_WORKFLOW_ID } from '@/services/evesense/workflows/blueprints';
import { bundledWorkflowCatalog } from '@/services/evesense/workflows/catalog';
import { SectionLabel } from '@/screens/EveSenseShared';
import { BlueprintActions } from '@/screens/EveSenseShared/BlueprintActions';
import { createStyles } from './styles';

/** The ready-made n8n or Make workflows for this template. */
export const TemplateBlueprints: React.FC<{ templateId: string }> = ({
  templateId,
}) => {
  const { t, i18n } = useTranslation();
  const { theme, radiusTokens } = useThemeMode();
  const styles = useMemo(
    () => createStyles(theme, radiusTokens.card),
    [theme, radiusTokens.card],
  );
  const language = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi';
  const workflows = useMemo(
    () =>
      bundledWorkflowCatalog()
        .workflows.filter(item => item.templateId === templateId && item.artifact)
        .sort((a, b) => Number(b.id === FEATURED_WORKFLOW_ID) - Number(a.id === FEATURED_WORKFLOW_ID)),
    [templateId],
  );
  if (!workflows.length) return null;
  return (
    <>
      <SectionLabel>{t('evesense.workflowCatalog.forTemplate')}</SectionLabel>
      {workflows.map(item => (
        <View
          key={item.id}
          style={styles.card}
          testID={`template-workflow-${item.id}`}
        >
          <AppText style={styles.title}>{item.name[language]}</AppText>
          <AppText style={styles.provider}>
            {item.provider === 'make' ? 'Make' : item.provider}
          </AppText>
          <BlueprintActions id={item.id} provider={item.provider} />
        </View>
      ))}
    </>
  );
};
