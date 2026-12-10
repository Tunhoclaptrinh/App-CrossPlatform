import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Share, View } from 'react-native';
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Cpu,
  Share2,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppChip,
  AppSelect,
  AppText,
  CupertinoIconTile,
  AppScrollView,
} from '@/components';
import { Palette } from '@/constants';
import { useAppStore, useThemeMode, useToast } from '@/hooks';
import { clipboardHelper } from '@/utils';
import {
  bundledWorkflowCatalog,
  fetchWorkflowCatalog,
  filterWorkflows,
} from '@/services/evesense/workflows/catalog';
import { createStyles } from './styles';

const PROVIDER_COLORS: Record<string, string> = {
  make: Palette.violet[600],
  n8n: Palette.rose[600],
  gateway: Palette.primary[600],
  device: Palette.emerald[600],
};

/** Display names for provider filters (n8n is lowercase by brand). */
const PROVIDER_LABELS: Record<string, string> = {
  make: 'Make',
  n8n: 'n8n',
  gateway: 'Gateway',
};

export function WorkflowCatalogPanel({ query }: { query: string }) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const toast = useToast();
  const styles = createStyles(theme);
  const gateways = useAppStore(state => state.connections).filter(
    item => item.provider === 'gateway',
  );
  const [catalog, setCatalog] = useState(bundledWorkflowCatalog);
  const [provider, setProvider] = useState('all');
  const [gatewayId, setGatewayId] = useState('');
  const [source, setSource] = useState<string>();
  const [expanded, setExpanded] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef<AbortController | null>(null);
  const cancelPending = useCallback(() => {
    request.current?.abort();
  }, []);
  useEffect(() => cancelPending, [cancelPending]);
  const gateway = gateways.find(item => item.id === gatewayId) ?? gateways[0];
  const visible = filterWorkflows(catalog, query, provider);
  const language = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi';
  const refresh = async () => {
    if (!gateway || request.current) return;
    const abort = new AbortController();
    request.current = abort;
    setBusy(true);
    setError(false);
    try {
      const next = await fetchWorkflowCatalog(gateway, abort.signal);
      if (!abort.signal.aborted) {
        setCatalog(next);
        setSource(gateway.name);
        setExpanded(undefined);
      }
    } catch {
      if (!abort.signal.aborted) setError(true);
    } finally {
      if (request.current === abort) request.current = null;
      if (!abort.signal.aborted) setBusy(false);
    }
  };
  const copy = async (path: string) => {
    try {
      await clipboardHelper.copy(path);
      // Base clipboard helper is in-memory only; the OS share sheet provides a real handoff.
      await Share.share({ message: path });
    } catch {
      toast.show('error', t('evesense.workflowCatalog.shareFailed'));
    }
  };
  return (
    <View style={styles.section} testID="workflow-catalog-panel">
      <View style={styles.heading}>
        <CupertinoIconTile icon={Workflow} baseColor={theme.primary} size="sm" />
        <AppText style={styles.title}>
          {t('evesense.workflowCatalog.title')}
        </AppText>
        <AppBadge label={String(visible.length)} variant="neutral" />
      </View>
      <AppText style={styles.text}>
        {t('evesense.workflowCatalog.intro')}
      </AppText>
      <AppText style={styles.text}>
        {source
          ? t('evesense.workflowCatalog.remoteSource', { name: source })
          : t('evesense.workflowCatalog.bundledSource')}
      </AppText>
      {gateways.length > 0 && (
        <AppSelect
          label={t('evesense.workflowCatalog.gateway')}
          value={gateway?.id ?? ''}
          options={gateways.map(item => ({ value: item.id, label: item.name }))}
          disabled={busy}
          onSelect={setGatewayId}
        />
      )}
      <View style={styles.actions}>
        <AppButton
          title={t('evesense.workflowCatalog.refresh')}
          variant="tonal"
          testID="refresh-workflow-catalog"
          loading={busy}
          disabled={!gateway || busy}
          onPress={refresh}
        />
        {source && (
          <AppButton
            title={t('evesense.workflowCatalog.restoreBundled')}
            variant="outline"
            disabled={busy}
            testID="restore-bundled-catalog"
            onPress={() => {
              setCatalog(bundledWorkflowCatalog());
              setSource(undefined);
              setError(false);
            }}
          />
        )}
      </View>
      {!gateway && (
        <AppText style={styles.text}>
          {t('evesense.workflowCatalog.noGateway')}
        </AppText>
      )}
      {error && (
        <AppText accessibilityRole="alert">
          {t('evesense.workflowCatalog.loadFailed')}
        </AppText>
      )}
      <AppScrollView
        horizontal
        indicatorVisible={false}
        removeClippedSubviews={false}
        style={styles.rail}
        contentContainerStyle={styles.railContent}
        showsHorizontalScrollIndicator={false}
      >
        {['all', 'make', 'n8n', 'gateway', 'device'].map(value => (
          <View key={value} testID={`catalog-provider-${value}`}>
            <AppChip
              size="sm"
              selected={provider === value}
              label={
                value === 'all'
                  ? t('evesense.workflowCatalog.all')
                  : value === 'device'
                  ? t('evesense.deviceOnly')
                  : PROVIDER_LABELS[value] ?? value
              }
              onPress={() => setProvider(value)}
            />
          </View>
        ))}
      </AppScrollView>
      {!visible.length && (
        <AppText>{t('evesense.workflowCatalog.empty')}</AppText>
      )}
      {visible.map(item => {
        const Icon =
          item.id === 'expense-copilot'
            ? Bot
            : item.id === 'vision-drive'
            ? Sparkles
            : item.id === 'field-incident'
            ? Zap
            : Cpu;
        return (
          <AppCard
            key={item.id}
            surface="theme"
            shadow="none"
            gap="md"
            testID={`workflow-${item.id}`}
            onPress={() =>
              copy(
                `${item.provider === 'device' ? 'app' : 'server'}/${
                  item.artifact?.path ?? item.guidePath
                }`,
              )
            }
          >
            <View style={styles.itemRow}>
              <CupertinoIconTile
                icon={Icon}
                baseColor={PROVIDER_COLORS[item.provider] ?? theme.primary}
                size="md"
              />
              <View style={styles.itemText}>
                <AppText style={styles.itemTitle}>{item.name[language]}</AppText>
                <AppText style={styles.text} numberOfLines={2}>
                  {item.summary[language]}
                </AppText>
              </View>
            </View>
            <View style={styles.metaRow}>
              <AppText style={styles.meta}>
                {`${
                  item.provider === 'device'
                    ? t('evesense.deviceOnly')
                    : item.provider.charAt(0).toUpperCase() + item.provider.slice(1)
                } · v${item.version}`}
              </AppText>
              <View
                style={[
                  styles.status,
                  item.readiness === 'available'
                    ? styles.statusReady
                    : styles.statusPending,
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    item.readiness === 'available'
                      ? styles.statusDotReady
                      : styles.statusDotPending,
                  ]}
                />
                <AppText style={styles.statusText}>
                  {t(`evesense.workflowCatalog.readiness.${item.readiness}`)}
                </AppText>
              </View>
            </View>
            <View style={styles.itemActions}>
              <AppButton
                title={t('evesense.workflowCatalog.setup')}
                variant="tonal"
                size="sm"
                rightIcon={
                  expanded === item.id ? (
                    <ChevronUp size={16} color={theme.primary} />
                  ) : (
                    <ChevronDown size={16} color={theme.primary} />
                  )
                }
                testID={`workflow-details-${item.id}`}
                onPress={() =>
                  setExpanded(expanded === item.id ? undefined : item.id)
                }
              />
              {item.artifact && (
                <AppButton
                  title={t('evesense.workflowCatalog.copyBlueprint')}
                  variant="ghost"
                  size="sm"
                  leftIcon={<Share2 color={theme.primary} size={15} />}
                  testID={`copy-workflow-${item.id}`}
                  onPress={() => copy(`server/${item.artifact!.path}`)}
                />
              )}
            </View>
            {expanded === item.id && (
              <View style={styles.details}>
                <AppText style={styles.text}>
                  {t('evesense.workflowCatalog.inputs', {
                    value: item.inputs
                      .map(kind =>
                        t(`evesense.workflowCatalog.inputKinds.${kind}`),
                      )
                      .join(', '),
                  })}
                </AppText>
                <AppText style={styles.text}>
                  {t('evesense.workflowCatalog.outputs', {
                    value: item.outputs
                      .map(kind =>
                        t(`evesense.workflowCatalog.outputKinds.${kind}`),
                      )
                      .join(', '),
                  })}
                </AppText>
                <AppText style={styles.text}>
                  {t(
                    item.offlineSupported
                      ? 'evesense.workflowCatalog.offline'
                      : 'evesense.workflowCatalog.online',
                  )}
                </AppText>
                {item.model.execution !== 'builtin_rules' && (
                  <AppText style={styles.text}>
                    {t('evesense.workflowCatalog.modelConfig')}
                  </AppText>
                )}
                {item.reviewRequired && (
                  <AppText style={styles.text}>
                    {t('evesense.workflowCatalog.review')}
                  </AppText>
                )}
                {item.setup.map((step, index) => (
                  <AppText key={index} style={styles.text}>
                    {index + 1}. {step[language]}
                  </AppText>
                ))}
                <AppButton
                  title={t('evesense.workflowCatalog.copyGuide')}
                  variant="outline"
                  testID={`copy-workflow-guide-${item.id}`}
                  onPress={() =>
                    copy(
                      `${item.provider === 'device' ? 'app' : 'server'}/${
                        item.guidePath
                      }`,
                    )
                  }
                />
              </View>
            )}
          </AppCard>
        );
      })}
    </View>
  );
}
