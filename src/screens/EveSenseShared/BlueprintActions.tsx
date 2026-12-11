import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Copy, Download } from 'lucide-react-native';
import { useToast } from '@/hooks';
import {
  blueprintFile,
  copyBlueprint,
  saveBlueprint,
} from '@/services/evesense/workflows/blueprints';
import { TextLinkButton } from './TextLinkButton';
import { blueprintActionsStyles as styles } from './blueprintActionsStyles';

/** Take a workflow file to n8n or Make. */
export const BlueprintActions: React.FC<{ id: string; provider: string }> = ({
  id,
  provider,
}) => {
  const { t } = useTranslation();
  const toast = useToast();
  const file = blueprintFile(id)?.file;
  if (!file) return null;
  const copy = async () => {
    const result = await copyBlueprint(id);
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
  const save = async () => {
    const result = await saveBlueprint(id);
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
        onPress={copy}
      />
      <TextLinkButton
        title={t('evesense.workflowCatalog.saveFile')}
        icon={Download}
        testID={`save-workflow-${id}`}
        onPress={save}
      />
    </View>
  );
};
