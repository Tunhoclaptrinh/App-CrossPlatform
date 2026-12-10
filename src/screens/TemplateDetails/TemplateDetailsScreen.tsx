import React from 'react';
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
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppText,
  AppScreenLayout,
  AppCard,
  AppDivider,
  CupertinoIconTile,
} from '@/components';
import { BorderRadius, Palette } from '@/constants';
import { getEveSenseTemplate } from '@/constants/evesenseTemplates';
import { useAppStore, useThemeMode } from '@/hooks';
import type { TemplateDetailsScreenProps } from '@/navigation/types';
import { createStyles } from './styles';
import { FadeInView, SectionLabel } from '@/screens/EveSenseShared';
import { SceneBanner } from '@/screens/EveSenseShared/appearance';
import { TemplateFlow } from './components/TemplateFlow/TemplateFlow';

const SECTION_META: Record<
  'output' | 'destination' | 'requirements' | 'costs',
  { icon: LucideIcon; color: string }
> = {
  output: { icon: Target, color: Palette.primary[600] },
  destination: { icon: Route, color: Palette.violet[600] },
  requirements: { icon: ListChecks, color: Palette.emerald[600] },
  costs: { icon: Wallet, color: Palette.amber[600] },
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

  return (
    <AppScreenLayout
      surface="theme"
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.templateDetails', 'Chi tiết mẫu'),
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
            leftIcon={<Plus size={18} color="#FFFFFF" strokeWidth={2.5} />}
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
              { value: `v${template.version}`, label: t('evesense.details.statVersion') },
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
          <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
            {template.requiredInputs.map(input => (
              <View key={input} style={styles.inputItemRow}>
                <View style={styles.inputItemIconWrap}>
                  {input === 'file' ? <FileText size={15} color={theme.primary} strokeWidth={2.2} />
                    : input === 'conversation' ? <MessageSquare size={15} color={theme.primary} strokeWidth={2.2} />
                    : <Camera size={15} color={theme.primary} strokeWidth={2.2} />}
                </View>
                <AppText color={theme.text} style={styles.inputItemText}>
                  {t(`evesense.inputs.${input}`)}
                </AppText>
                <AppBadge
                  label={t('common.required', 'Bắt buộc')}
                  variant="neutral"
                  size="sm"
                  shape="pill"
                />
              </View>
            ))}
            {template.allowsNote && (
              <View style={styles.inputItemRow}>
                <View style={styles.inputItemIconWrap}>
                  <FileText size={15} color={theme.textSecondary} strokeWidth={2.2} />
                </View>
                <AppText color={theme.textSecondary} style={styles.inputItemText}>
                  {t('evesense.optionalNote')}
                </AppText>
                <AppBadge
                  label={t('common.optional', 'Tùy chọn')}
                  variant="neutral"
                  size="sm"
                  shape="pill"
                />
              </View>
            )}
          </AppCard>
          <SectionLabel>{t('evesense.details.what')}</SectionLabel>
          <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
            {(['output', 'destination', 'requirements', 'costs'] as const).map(
              (section, index) => (
                <React.Fragment key={section}>
                  {index > 0 && <AppDivider />}
                  <View style={styles.detailRow}>
                    <CupertinoIconTile
                      icon={SECTION_META[section].icon}
                      baseColor={SECTION_META[section].color}
                      size="sm"
                    />
                    <View style={styles.detailText}>
                      <AppText variant="subtitle" style={styles.detailTitle}>
                        {t(`evesense.sections.${section}`)}
                      </AppText>
                      <AppText color={theme.textSecondary}>
                        {t(`evesense.templates.${template.id}.${section}`)}
                      </AppText>
                    </View>
                  </View>
                </React.Fragment>
              ),
            )}
          </AppCard>
          <AppText variant="caption" color={theme.textSecondary}>
            {t('evesense.templateOfficialNotice')}
          </AppText>
        </>
      )}
    </AppScreenLayout>
  );
};
