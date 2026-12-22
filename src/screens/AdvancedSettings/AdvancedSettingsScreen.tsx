import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Bot,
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
  EmptyState,
  AppListItem,
  AppScreenLayout,
  CupertinoIconTile,
} from '@/components';
import { Palette } from '@/constants';
import { BUILTIN_EXTENSIONS } from '@/extensions';
import { useAppStore, useThemeMode } from '@/hooks';
import type { AdvancedSettingsScreenProps } from '@/navigation/types';
import { RoutingModePicker } from '@/screens/EveSenseSettings/components/RoutingModePicker';
import { matchesSettings } from '@/screens/EveSenseSettings/settingsSearch';
import { BorderRadius } from '@/constants';
import {
  matchesConnection,
  ConnectionManager,
} from '@/screens/EveSenseSettings/components/ConnectionManager';
import { OnDeviceAiPanel } from '@/screens/EveSenseSettings/components/OnDeviceAiPanel/OnDeviceAiPanel';
import { CloudRouterPanel } from '@/screens/EveSenseSettings/components/CloudRouterPanel/CloudRouterPanel';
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
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const connections = useAppStore(state => state.connections);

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
      connections.some(conn => matchesConnection(query, conn)),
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
    <AppListGroup surface="theme" style={styles.group}>
      {extensions.map((ext, index) => {
        const runtime =
          ext.runtime === 'local' || ext.runtime === 'hybrid'
            ? ext.runtime
            : 'cloud';
        return (
          <AppListItem
            key={ext.id}
            title={extensionName(ext)}
            subtitle={extensionText(ext)}
            numberOfLinesSubtitle={4}
            showDivider={index < extensions.length - 1}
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
      {show.connections && <ConnectionManager query={query} />}
      {showTools && (
        <View style={styles.section}>
          <SectionLabel>{t('evesense.advanced.tools')}</SectionLabel>
          {show.ai && (
            <Disclosure
              testID="toggle-on-device-ai"
              icon={Cpu}
              title={t('evesense.advanced.aiRow')}
              subtitle={t('evesense.advanced.aiHint')}
            >
              <OnDeviceAiPanel />
            </Disclosure>
          )}
          {show.cloudRouter && (
            <Disclosure
              testID="toggle-cloud-router"
              icon={Bot}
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
                icon={Sparkles}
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
