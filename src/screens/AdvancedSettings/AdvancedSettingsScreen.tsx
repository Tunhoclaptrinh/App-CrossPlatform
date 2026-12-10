import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Cpu,
  Receipt,
  Server,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
  AppBadge,
  AppListGroup,
  AppListItem,
  AppScreenLayout,
  CupertinoIconTile,
} from '@/components';
import { Palette } from '@/constants';
import { BUILTIN_EXTENSIONS } from '@/extensions';
import { useAppStore, useThemeMode } from '@/hooks';
import type { AdvancedSettingsScreenProps } from '@/navigation/types';
import { RoutingModePicker } from '@/screens/EveSenseSettings/components/RoutingModePicker';
import { ConnectionManager } from '@/screens/EveSenseSettings/components/ConnectionManager';
import { OnDeviceAiPanel } from '@/screens/EveSenseSettings/components/OnDeviceAiPanel/OnDeviceAiPanel';
import { WorkflowCatalogPanel } from '@/screens/TemplateLibrary/components/WorkflowCatalogPanel/WorkflowCatalogPanel';
import { Disclosure, SectionLabel } from '@/screens/EveSenseShared';
import { createStyles } from './styles';

const EXTENSION_ICONS: Record<string, LucideIcon> = {
  Receipt,
  Zap,
  ShieldCheck,
  Server,
  Workflow,
};

const RUNTIME_COLORS = {
  local: Palette.emerald[600],
  hybrid: Palette.primary[600],
  cloud: Palette.violet[600],
} as const;

/** Technical controls kept out of the main Settings list. */
export const AdvancedSettingsScreen: React.FC<AdvancedSettingsScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const language = useAppStore(state => state.language);
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <AppScreenLayout
      surface="theme"
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.advanced.title'),
        subtitle: t('evesense.advanced.subtitle'),
        showBack: navigation.canGoBack(),
        onBack: navigation.canGoBack() ? () => navigation.goBack() : undefined,
      }}
    >
      <RoutingModePicker />
      <ConnectionManager />
      <SectionLabel>{t('evesense.localAi.title')}</SectionLabel>
      <Disclosure
        testID="toggle-on-device-ai"
        icon={Cpu}
        title={t('evesense.advanced.aiRow')}
        subtitle={t('evesense.advanced.aiHint')}
      >
        <OnDeviceAiPanel />
      </Disclosure>
      <SectionLabel>{t('evesense.workflowCatalog.title')}</SectionLabel>
      <Disclosure
        testID="toggle-workflows"
        icon={Workflow}
        title={t('evesense.advanced.workflowRow')}
        subtitle={t('evesense.advanced.workflowHint')}
      >
        <WorkflowCatalogPanel query="" />
      </Disclosure>

      <View style={styles.section}>
        <SectionLabel>{t('evesense.advanced.extensions')}</SectionLabel>
        <AppListGroup
          surface="theme"
          footer={t('evesense.advanced.extensionsHint')}
        >
          {BUILTIN_EXTENSIONS.map((ext, index) => {
            const runtime =
              ext.runtime === 'local' || ext.runtime === 'hybrid'
                ? ext.runtime
                : 'cloud';
            return (
              <AppListItem
                key={ext.id}
                title={language === 'vi' ? ext.nameVi : ext.name}
                subtitle={ext.description}
                numberOfLinesSubtitle={2}
                showDivider={index < BUILTIN_EXTENSIONS.length - 1}
                leading={
                  <CupertinoIconTile
                    icon={EXTENSION_ICONS[ext.icon] ?? Sparkles}
                    baseColor={RUNTIME_COLORS[runtime]}
                    size="sm"
                  />
                }
                trailing={
                  <AppBadge
                    label={t(
                      `evesense.advanced.runtime${
                        runtime === 'local'
                          ? 'Local'
                          : runtime === 'hybrid'
                          ? 'Hybrid'
                          : 'Cloud'
                      }`,
                    )}
                    variant={runtime === 'local' ? 'success' : 'neutral'}
                    size="sm"
                    shape="pill"
                  />
                }
              />
            );
          })}
        </AppListGroup>
      </View>
    </AppScreenLayout>
  );
};
