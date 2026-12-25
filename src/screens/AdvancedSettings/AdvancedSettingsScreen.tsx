import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Cloud,
  Images,
  LayoutGrid,
  Receipt,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
  AppBadge,
  AppListGroup,
  EmptyState,
  AppListItem,
  AppScreenLayout,
  AppText,
} from '@/components';
import { BorderRadius, Spacing } from '@/constants';
import { BUILTIN_EXTENSIONS } from '@/extensions';
import { useAppStore, useThemeMode } from '@/hooks';
import type { AdvancedSettingsScreenProps } from '@/navigation/types';
import { RoutingModePicker } from '@/screens/EveSenseSettings/components/RoutingModePicker';
import { matchesSettings } from '@/screens/EveSenseSettings/settingsSearch';
import {
  matchesConnection,
  ConnectionManager,
} from '@/screens/EveSenseSettings/components/ConnectionManager';
import { useAccountGatewayWorkflows } from '@/screens/EveSenseSettings/components/ConnectionOverview/useAccountGatewayWorkflows';
import { OnDeviceAiPanel } from '@/screens/EveSenseSettings/components/OnDeviceAiPanel/OnDeviceAiPanel';
import { CloudRouterPanel } from '@/screens/EveSenseSettings/components/CloudRouterPanel/CloudRouterPanel';
import { WorkflowCatalogPanel } from '@/screens/TemplateLibrary/components/WorkflowCatalogPanel/WorkflowCatalogPanel';
import { Disclosure, SectionLabel, SoftIcon } from '@/screens/EveSenseShared';
import { createStyles } from './styles';

const EXTENSION_ICONS: Record<string, LucideIcon> = {
  Receipt,
  Zap,
  ShieldCheck,
  Server,
  Workflow,
  Sparkles: Images,
};

const RUNTIME_LABELS = {
  local: 'evesense.advanced.runtimeLocal',
  hybrid: 'evesense.advanced.runtimeHybrid',
  cloud: 'evesense.advanced.runtimeCloud',
} as const;

/** Technical controls kept out of the main Settings list. */
export const AdvancedSettingsScreen: React.FC<AdvancedSettingsScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { width, fontScale } = useWindowDimensions();
  const stackRuntimeBadge = width < 360 || fontScale >= 1.25;

  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const connections = useAppStore(state => state.connections);
  const accountProfiles = useAppStore(state => state.accountConnectionProfiles);
  const gatewayCatalog = useAccountGatewayWorkflows();

  // Screen copy rather than registry text: it must match what the app really does.
  const extensionName = (ext: (typeof BUILTIN_EXTENSIONS)[number]) =>
    t(`evesense.advanced.module.${ext.id}.name`, {
      defaultValue: ext.name,
    });
  const extensionText = (ext: (typeof BUILTIN_EXTENSIONS)[number]) =>
    t(`evesense.advanced.module.${ext.id}.description`, {
      defaultValue: ext.description,
    });
  const found = (...keys: string[]) =>
    matchesSettings(query, ...keys.map(key => t(`evesense.${key}`)));
  const extensions = BUILTIN_EXTENSIONS.filter(ext =>
    matchesSettings(query, extensionName(ext), extensionText(ext)),
  );
  const show = {
    routing: found(
      'router.settingsTitle',
      'router.modes.hybrid_auto.title',
      'router.modes.cloud_ai.title',
      'router.modes.edge_local.title',
    ),
    connections:
      found('connections.title') ||
      connections.some(conn => matchesConnection(query, conn)) ||
      accountProfiles.some(profile => matchesSettings(query, profile.name)) ||
      gatewayCatalog.groups.some(group => group.workflows.some(workflow => matchesSettings(query, workflow.name, group.base))),
    ai: found('localAi.title', 'advanced.aiRow', 'advanced.aiHint'),
    cloudRouter: found('cloudRouter.title', 'cloudRouter.hint', 'cloudRouter.keyLabel'),
    workflows: found(
      'workflowCatalog.title',
      'advanced.workflowRow',
      'advanced.workflowHint',
    ),
  };
  const showExtensions = extensions.length > 0;
  const showTools = show.ai || show.cloudRouter || show.workflows || showExtensions;

  const extensionList = (
    <AppListGroup surface="solid" borderRadius={BorderRadius.lg} style={styles.group}>
      {extensions.map((ext, index) => {
        const description = extensionText(ext);
        const badge = (
          <AppBadge
            label={t(RUNTIME_LABELS[ext.runtime])}
            variant="neutral"
            size="sm"
            shape="pill"
            style={styles.runtimeBadge}
          />
        );
        return (
          <AppListItem
            key={ext.id}
            title={extensionName(ext)}
            subtitle={stackRuntimeBadge ? (
              <View style={styles.stackedRuntime}>
                <AppText style={styles.extensionDescription}>{description}</AppText>
                {badge}
              </View>
            ) : description}
            style={styles.extensionRow}
            titleStyle={styles.extensionTitle}
            subtitleStyle={styles.extensionDescription}
            numberOfLinesTitle={0}
            numberOfLinesSubtitle={0}
            dividerInset={Spacing.base}
            showDivider={index < extensions.length - 1}
            leading={<SoftIcon icon={EXTENSION_ICONS[ext.icon] ?? Sparkles} />}
            trailing={stackRuntimeBadge ? undefined : badge}
          />
        );
      })}
    </AppListGroup>
  );

  return (
    <AppScreenLayout
      surface="theme"
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.advanced.title'),
        subtitle: t('evesense.advanced.subtitle'),
        showBack: navigation.canGoBack(),
        onBack: navigation.canGoBack() ? () => navigation.goBack() : undefined,
        searchable: true,
        isSearching: searching,
        onSearchToggle: (next: boolean) => {
          setSearching(next);
          if (!next) setQuery('');
        },
        searchValue: query,
        onSearchChange: setQuery,
        searchPlaceholder: t('evesense.advanced.searchPlaceholder'),
      }}
    >
      {!show.routing && !show.connections && !showTools && (
        <EmptyState
          size="sm"
          title={t('evesense.settings.noResults')}
          description={t('evesense.tryDifferentSearch')}
          actionText={t('evesense.clearSearch')}
          borderRadius={BorderRadius.pill}
          onActionPress={() => setQuery('')}
        />
      )}
      {show.routing && <RoutingModePicker />}
      {show.connections && <ConnectionManager query={query} gatewayCatalog={gatewayCatalog} />}
      {showTools && (
        <View style={styles.section}>
          <SectionLabel>{t('evesense.advanced.tools')}</SectionLabel>
          {show.ai && (
            <Disclosure
              testID="toggle-on-device-ai"
              icon={Smartphone}
              title={t('evesense.advanced.aiRow')}
              subtitle={t('evesense.advanced.aiHint')}
            >
              <OnDeviceAiPanel />
            </Disclosure>
          )}
          {show.cloudRouter && (
            <Disclosure
              testID="toggle-cloud-router"
              icon={Cloud}
              title={t('evesense.cloudRouter.title')}
              subtitle={t('evesense.cloudRouter.hint')}
            >
              <CloudRouterPanel />
            </Disclosure>
          )}
          {show.workflows && (
            <Disclosure
              testID="toggle-workflows"
              icon={Workflow}
              title={t('evesense.advanced.workflowRow')}
              subtitle={t('evesense.advanced.workflowHint')}
            >
              <WorkflowCatalogPanel query="" />
            </Disclosure>
          )}
          {/* A search for a module shows it straight away. */}
          {showExtensions &&
            (query ? (
              extensionList
            ) : (
              <Disclosure
                testID="toggle-extensions"
                icon={LayoutGrid}
                title={t('evesense.advanced.extensionsRow', {
                  count: BUILTIN_EXTENSIONS.length,
                })}
                subtitle={t('evesense.advanced.extensionsHint')}
              >
                {extensionList}
              </Disclosure>
            ))}
        </View>
      )}
    </AppScreenLayout>
  );
};
