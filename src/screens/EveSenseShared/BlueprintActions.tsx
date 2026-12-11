import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Copy, Download, KeyRound } from 'lucide-react-native';
import { useToast } from '@/hooks';
import {
  blueprintFile,
  copyWorkflow,
  saveWorkflow,
  type BlueprintSource,
} from '@/services/evesense/workflows/blueprints';
import { findPlaceholders } from '@/services/evesense/workflows/sanitizeBlueprint';
import { FillValuesSheet } from './FillValuesSheet';
import { TextLinkButton } from './TextLinkButton';
import { blueprintActionsStyles as styles } from './blueprintActionsStyles';

/** Take a workflow file to n8n or Make. */
export const BlueprintActions: React.FC<{
  id: string;
  provider: string;
  /** A file that is not bundled with the app (an imported template). */
  source?: BlueprintSource;
}> = ({ id, provider, source }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [filling, setFilling] = useState(false);
  const blueprint = source ?? blueprintFile(id);
  if (!blueprint) return null;
  const { file } = blueprint;
  const names = findPlaceholders(blueprint.text);
  const copy = async (content: BlueprintSource) => {
    const result = await copyWorkflow(content);
    if (result === 'done')
      toast.show(
        'success',
        t(
          provider === 'n8n'
            ? 'evesense.workflowCatalog.copiedN8n'
            : 'evesense.workflowCatalog.copiedMake',
        ),
      );
    else if (result === 'failed')
      toast.show('error', t('evesense.workflowCatalog.shareFailed'));
  };
  const save = async (content: BlueprintSource) => {
    const result = await saveWorkflow(content);
    if (result === 'done')
      toast.show('success', t('evesense.workflowCatalog.saved', { file }));
    else if (result === 'failed')
      toast.show('error', t('evesense.workflowCatalog.saveFailed'));
  };
  return (
    <View style={styles.row}>
      <TextLinkButton
        title={t('evesense.workflowCatalog.copyJson')}
        icon={Copy}
        testID={`copy-workflow-${id}`}
        onPress={() => copy(blueprint)}
      />
      <TextLinkButton
        title={t('evesense.workflowCatalog.saveFile')}
        icon={Download}
        testID={`save-workflow-${id}`}
        onPress={() => save(blueprint)}
      />
      {names.length > 0 && (
        <TextLinkButton
          title={t('evesense.workflowTemplates.fill')}
          icon={KeyRound}
          testID={`fill-workflow-${id}`}
          onPress={() => setFilling(true)}
        />
      )}
      {filling && (
        <FillValuesSheet
          names={names}
          source={blueprint}
          onCopy={copy}
          onSave={save}
          onClose={() => setFilling(false)}
        />
      )}
    </View>
  );
};
