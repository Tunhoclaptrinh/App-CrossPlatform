import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Camera,
  FileText,
  MessageSquare,
  Target,
  Route,
  ListChecks,
  Wallet,
  CalendarDays,
  Package,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppText,
  AppScreenLayout,
  AppListGroup,
  AppListItem,
} from '@/components';
import { BorderRadius, Palette } from '@/constants';
import type { EveSenseInput } from '@/types/evesense';
import { getEveSenseTemplate } from '@/constants/evesenseTemplates';
import { useAppStore, useThemeMode } from '@/hooks';
import type { TemplateDetailsScreenProps } from '@/navigation/types';
import { createStyles } from './styles';
import {
  FadeInView,
  SectionLabel,
  SoftIcon,
} from '@/screens/EveSenseShared';
import { SceneBanner } from '@/screens/EveSenseShared/appearance';
import { TemplateFlow } from './components/TemplateFlow/TemplateFlow';
import { bundledWorkflowCatalog } from '@/services/evesense/workflows/catalog';
import { TemplateBlueprints } from './components/TemplateBlueprints/TemplateBlueprints';

const PROVIDER_NAMES: Record<string, string> = {
  make: 'Make.com',
  n8n: 'n8n',
  gateway: 'Gateway',
};

/** Which connection kinds this template really ships workflows for, in catalog order. */
export function templateProviders(templateId: string): string[] {
  const names = bundledWorkflowCatalog()
    .workflows.filter(item => item.templateId === templateId && item.artifact)
    .map(item => PROVIDER_NAMES[item.provider])
    .filter(Boolean);
  return Array.from(new Set(names));
}

const SECTION_ICONS: Record<
  'output' | 'destination' | 'requirements' | 'costs',
  LucideIcon
> = {
  output: Target,
  destination: Route,
  requirements: ListChecks,
  costs: Wallet,
};

const INPUT_ICONS: Record<EveSenseInput, LucideIcon> = {
  photo: Camera,
  file: FileText,
  conversation: MessageSquare,
  calendarForm: CalendarDays,
  itemDetails: Package,
};

export const TemplateDetailsScreen: React.FC<TemplateDetailsScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { theme, radiusTokens } = useThemeMode();
  const styles = createStyles(theme, radiusTokens.card);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const template = getEveSenseTemplate(route.params.templateId);
  const providers = useMemo(
    () => templateProviders(route.params.templateId),
    [route.params.templateId],
  );

  return (
    <AppScreenLayout
      surface="theme"
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.templateDetails'),
        subtitle: template
          ? t(`evesense.templates.${template.id}.title`)
          : undefined,
        showBack: true,
        backStyle: 'circle',
        backTitle: t('common.back'),
        onBack: navigation.goBack,
        rightAction: (
          <AppBadge
            label={t('evesense.officialTemplate')}
            variant="primary"
            size="sm"
            shape="pill"
          />
        ),
      }}
      footer={
        template && (
          <AppButton
            title={t('evesense.installTemplate')}
            testID="install-template"
            borderRadius={BorderRadius.pill}
            disabled={hydration !== 'ready'}
            leftIcon={<Plus size={18} color={Palette.white} strokeWidth={2.5} />}
            textStyle={styles.installTemplateBtnText}
            onPress={() =>
              navigation.navigate('QuickTaskEditor', {
                templateId: template.id,
              })
            }
          />
        )
      }
    >
      {!template ? (
        <AppText accessibilityRole="alert">{t('evesense.notFound')}</AppText>
      ) : (
        <>
          <FadeInView>
            <SceneBanner
              title={t(`evesense.templates.${template.id}.title`)}
              subtitle={t(`evesense.templates.${template.id}.summary`)}
            />
          </FadeInView>
          <View style={styles.stats}>
            {[
              { value: String(template.requiredInputs.length), label: t('evesense.details.statInputs') },
              {
                value: t(template.handler === 'gateway' ? 'evesense.details.modeAuto' : 'evesense.details.modeDevice'),
                label: t('evesense.details.statMode'),
              },
            ].map(stat => (
              <View key={stat.label} style={styles.stat} accessible accessibilityLabel={`${stat.label}: ${stat.value}`}>
                <AppText style={styles.statValue}>{stat.value}</AppText>
                <AppText style={styles.statLabel}>{stat.label}</AppText>
              </View>
            ))}
          </View>
          <SectionLabel>{t('evesense.flow.title')}</SectionLabel>
          <TemplateFlow template={template} />
          <SectionLabel>{t('evesense.inputsTitle')}</SectionLabel>
          <AppListGroup surface="theme" style={styles.group}>
            {template.requiredInputs.map(input => (
              <AppListItem
                key={input}
                title={t(`evesense.inputs.${input}`)}
                numberOfLinesTitle={3}
                showChevron={false}
                leading={<SoftIcon icon={INPUT_ICONS[input]} />}
                trailing={
                  <AppText style={styles.required}>
                    {t('evesense.details.required')}
                  </AppText>
                }
              />
            ))}
            {template.allowsNote && (
              <AppListItem
                title={t('evesense.optionalNote')}
                numberOfLinesTitle={3}
                showChevron={false}
                leading={<SoftIcon icon={FileText} />}
                trailing={
                  <AppText style={styles.optional}>
                    {t('evesense.details.optional')}
                  </AppText>
                }
              />
            )}
          </AppListGroup>
          <SectionLabel>{t('evesense.details.what')}</SectionLabel>
          <AppListGroup surface="theme" style={styles.group}>
            {(['output', 'destination', 'requirements', 'costs'] as const).map(
              section => (
                <AppListItem
                  key={section}
                  title={t(`evesense.sections.${section}`)}
                  subtitle={t(`evesense.templates.${template.id}.${section}`)}
                  numberOfLinesSubtitle={12}
                  showChevron={false}
                  leading={<SoftIcon icon={SECTION_ICONS[section]} />}
                />
              ),
            )}
          </AppListGroup>
          <TemplateBlueprints templateId={template.id} />
          <AppText variant="caption" color={theme.textSecondary}>
            {template.handler === 'calendarEditor'
              ? t('evesense.templateOfficialNoticeDevice')
              : providers.length > 0
                ? t('evesense.templateOfficialNoticeProviders', {
                    providers: providers.join(', '),
                  })
                : t('evesense.templateOfficialNotice')}
          </AppText>
        </>
      )}
    </AppScreenLayout>
  );
};
