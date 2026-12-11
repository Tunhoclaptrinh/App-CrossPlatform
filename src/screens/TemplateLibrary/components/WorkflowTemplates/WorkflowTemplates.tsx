import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, FileJson, Trash2, Upload } from 'lucide-react-native';
import { AppBottomSheet, AppButton, AppInput, AppText, ConfirmDialog } from '@/components';
import { BorderRadius, Palette } from '@/constants';
import { useThemeMode, useToast } from '@/hooks';
import { SectionLabel } from '@/screens/EveSenseShared';
import { BlueprintActions } from '@/screens/EveSenseShared/BlueprintActions';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { FEATURED_WORKFLOW_ID } from '@/services/evesense/workflows/blueprints';
import { bundledWorkflowCatalog } from '@/services/evesense/workflows/catalog';
import {
  customTemplates,
  pickTemplateFile,
  type CustomTemplate,
} from '@/services/evesense/workflows/customTemplates';
import { MAX_TEMPLATE_CHARS } from '@/services/evesense/workflows/sanitizeBlueprint';
import { createStyles } from './styles';

const PREVIEW = 2;
const ERRORS = ['invalidTemplate', 'templateTooLarge', 'templateLimit'];

const fileName = (name: string) =>
  `${name.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'template'}.json`;

/** Workflow files to take to Make / n8n: the featured one first, then the user's imports. */
export const WorkflowTemplates: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { theme, radiusTokens } = useThemeMode();
  const toast = useToast();
  const solid = useSolidSheetStyle();
  const styles = useMemo(() => createStyles(theme, radiusTokens.card), [theme, radiusTokens.card]);
  const language = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi';
  const [imported, setImported] = useState<CustomTemplate[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [pasted, setPasted] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<CustomTemplate>();
  const featured = useMemo(
    () => bundledWorkflowCatalog().workflows.find(item => item.id === FEATURED_WORKFLOW_ID),
    [],
  );

  useEffect(() => {
    let alive = true;
    const load = () => {
      customTemplates.list().then(list => alive && setImported(list), () => undefined);
    };
    load();
    const unsubscribe = customTemplates.subscribe(load);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  const close = () => {
    // The pasted text may still hold keys: never keep it around.
    setPasted('');
    setSheet(false);
  };
  const add = async (read: () => Promise<string | undefined>) => {
    if (busy) return;
    setBusy(true);
    try {
      const raw = await read();
      if (raw === undefined) return;
      const entry = await customTemplates.add(raw, t('evesense.workflowTemplates.untitled'));
      close();
      toast.show('success', t('evesense.workflowTemplates.saved', { count: entry.removed }));
    } catch (error) {
      const code = error instanceof Error && ERRORS.includes(error.message) ? error.message : 'invalidTemplate';
      toast.show('error', t(`evesense.workflowTemplates.${code}`));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    const target = removing;
    setRemoving(undefined);
    if (target) await customTemplates.remove(target.id).catch(() => undefined);
  };

  const visible = showAll ? imported : imported.slice(0, PREVIEW);
  return (
    <View style={styles.section} testID="workflow-templates">
      <View style={styles.header}>
        <SectionLabel>{t('evesense.workflowTemplates.title')}</SectionLabel>
        <TextLinkButton
          title={t('evesense.workflowTemplates.import')}
          icon={Upload}
          testID="import-workflow-template"
          onPress={() => setSheet(true)}
        />
      </View>

      {featured && (
        <View style={styles.card} testID={`featured-workflow-${featured.id}`}>
          <AppText style={styles.title}>{featured.name[language]}</AppText>
          <AppText style={styles.meta}>{featured.summary[language]}</AppText>
          <BlueprintActions id={featured.id} provider={featured.provider} />
        </View>
      )}

      {visible.map(item => (
        <View key={item.id} style={styles.card} testID={`custom-template-${item.id}`}>
          <AppText style={styles.title}>{item.name}</AppText>
          <AppText style={styles.meta}>
            {`${item.provider === 'make' ? 'Make' : 'n8n'} · ${t('evesense.workflowTemplates.mine', { count: item.removed })}`}
          </AppText>
          <View style={styles.actions}>
            <BlueprintActions
              id={item.id}
              provider={item.provider}
              source={{ file: fileName(item.name), text: item.text }}
            />
            <TextLinkButton
              title={t('evesense.workflowTemplates.delete')}
              icon={Trash2}
              testID={`delete-template-${item.id}`}
              onPress={() => setRemoving(item)}
            />
          </View>
        </View>
      ))}
      {imported.length > PREVIEW && (
        <TextLinkButton
          title={t(showAll ? 'evesense.workflowTemplates.showLess' : 'evesense.workflowTemplates.showAll', {
            count: imported.length,
          })}
          trailingIcon={showAll ? ChevronUp : ChevronDown}
          testID="toggle-custom-templates"
          onPress={() => setShowAll(value => !value)}
        />
      )}

      <AppBottomSheet
        visible={sheet}
        onClose={close}
        title={t('evesense.workflowTemplates.import')}
        snapPoint="full"
        style={solid}
      >
        <View style={styles.sheet}>
          <AppText style={styles.meta}>{t('evesense.workflowTemplates.hint')}</AppText>
          <AppButton
            testID="pick-template-file"
            title={t('evesense.workflowTemplates.chooseFile')}
            borderRadius={BorderRadius.pill}
            leftIcon={<FileJson size={18} color={Palette.white} />}
            disabled={busy}
            onPress={() => add(pickTemplateFile)}
          />
          <AppInput
            testID="paste-template-input"
            variant="filled"
            contrast="high"
            label={t('evesense.workflowTemplates.paste')}
            value={pasted}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={MAX_TEMPLATE_CHARS + 1}
            style={styles.input}
            disabled={busy}
            onChangeText={setPasted}
          />
          <AppButton
            testID="add-pasted-template"
            title={t('evesense.workflowTemplates.addPasted')}
            variant="tonal"
            borderRadius={BorderRadius.pill}
            disabled={busy || !pasted.trim()}
            onPress={() => add(async () => pasted)}
          />
        </View>
      </AppBottomSheet>

      <ConfirmDialog
        visible={Boolean(removing)}
        title={t('evesense.workflowTemplates.deleteTitle')}
        message={removing?.name ?? ''}
        confirmText={t('evesense.workflowTemplates.delete')}
        cancelText={t('evesense.workflowTemplates.cancel')}
        destructive
        onConfirm={remove}
        onCancel={() => setRemoving(undefined)}
      />
    </View>
  );
};
