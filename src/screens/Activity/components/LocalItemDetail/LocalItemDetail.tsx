import React, { useEffect, useMemo, useState } from 'react';
import { Image, Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  CloudUpload,
  Copy,
  Pencil,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react-native';
import { readableAccentColor } from '@/utils/colorContrast';
import { AppBottomSheet, AppButton, AppInput, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { copyText } from '@/services/device/captureTools';
import {
  getReminders,
  remindersSupported,
  scheduleReminder,
} from '@/services/device/reminders';
import {
  offlineQueue,
  wasSendAttempted,
} from '@/services/evesense/offlineQueue';
import type { QueuedOfflineEvent } from '@/services/evesense/offlineQueue';
import {
  queuedFields,
  queuedText,
  queuedTime,
} from '@/services/evesense/queueSearch';
import { TextLinkButton } from '@/screens/EveSenseShared';
import type { InferredIntent } from '@/types/evesense';
import { FileRow } from './FileRow';
import { ReminderSection } from './ReminderSection';
import { createStyles } from './styles';
import { formatMoment } from './format';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';

const INTENTS: InferredIntent[] = [
  'auto',
  'expense',
  'inventory',
  'calendar',
  'incident',
];

export interface LocalItemDetailProps {
  /** The item being read; null closes the sheet. */
  item: QueuedOfflineEvent | null;
  /** Short delivery status shown under the title. */
  status: string;
  /** Name of the destination a resend would use; undefined without a connection. */
  cloudName?: string;
  busy: boolean;
  onClose(): void;
  onResend(item: QueuedOfflineEvent): void;
  onDelete(item: QueuedOfflineEvent): void;
  onAddConnection(): void;
  /** Re-read the queue after an edit. */
  onSaved(): void | Promise<void>;
}

export function LocalItemDetail(props: LocalItemDetailProps) {
  const { t } = useTranslation();
  const solid = useSolidSheetStyle();
  return (
    <AppBottomSheet
      visible={props.item !== null}
      onClose={props.onClose}
      title={t('evesense.localItem.title')}
      snapPoint="full"
      style={solid}
    >
      {props.item && (
        <DetailBody key={props.item.id} {...props} item={props.item} />
      )}
    </AppBottomSheet>
  );
}

function DetailBody({
  item,
  status,
  cloudName,
  busy,
  onResend,
  onDelete,
  onAddConnection,
  onSaved,
}: LocalItemDetailProps & { item: QueuedOfflineEvent }) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const text = queuedText(item);
  const fields = queuedFields(item);
  const intent = item.payload.inferredIntent ?? 'auto';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftIntent, setDraftIntent] = useState<InferredIntent>(intent);
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const sending = item.status === 'syncing';
  useEffect(() => {
    if (sending) setEditing(false);
  }, [sending]);

  const photo = item.payload.imageBase64
    ? item.payload.imageBase64.startsWith('data:')
      ? item.payload.imageBase64
      : `data:${item.payload.imageMimeType ?? 'image/jpeg'};base64,${
          item.payload.imageBase64
        }`
    : item.payload.imageUri;
  const files = item.payload.files ?? [];
  const rows = [
    ...(['amount', 'category', 'vendor', 'location'] as const)
      .filter(key => fields[key])
      .map(key => ({
        label: t(`evesense.localItem.fields.${key}`),
        value: String(fields[key]),
      })),
    ...(fields.custom ?? []),
  ];
  const shareable = [
    text || item.taskName,
    ...rows.map(row => `${row.label}: ${row.value}`),
  ].join('\n');

  const startEditing = () => {
    setDraft(text);
    setDraftIntent(intent);
    setAmount(fields.amount ?? '');
    setMessage('');
    setEditing(true);
  };

  const save = async () => {
    setSaving(true);
    const nextText = draft.trim();
    try {
      const outcome = await offlineQueue.edit(item.id, {
        text: nextText !== text ? nextText : undefined,
        intent: draftIntent !== intent ? draftIntent : undefined,
        amount:
          fields.amount !== undefined && amount !== fields.amount
            ? amount
            : undefined,
      });
      if (outcome !== 'saved') {
        setMessage(t(`evesense.localItem.edit.${outcome}`));
        return;
      }
      setEditing(false);
      setMessage(t('evesense.localItem.edit.saved'));
      // A pending reminder should show the new wording.
      if (remindersSupported() && nextText !== text) {
        const reminder = (await getReminders().catch(() => [])).find(
          entry => entry.id === item.id,
        );
        if (reminder && reminder.at > Date.now())
          await scheduleReminder({
            ...reminder,
            body: (nextText || item.taskName).slice(0, 160),
          }).catch(() => undefined);
      }
      await onSaved();
    } catch {
      setMessage(t('evesense.localItem.edit.error'));
    } finally {
      setSaving(false);
    }
  };

  const copy = async () => {
    const copied = await copyText(shareable).catch(() => false);
    setMessage(
      t(copied ? 'evesense.localItem.copied' : 'evesense.localItem.copyError'),
    );
  };
  const share = async () => {
    try {
      await Share.share({ message: shareable });
    } catch {
      setMessage(t('evesense.localItem.shareError'));
    }
  };

  return (
    <View style={styles.root} testID="local-item-detail">
      <AppText style={styles.meta}>
        {t(`evesense.router.intents.${intent}`)} ·{' '}
        {formatMoment(queuedTime(item), i18n.language)}
        {'\n'}
        {item.taskName} · {status}
      </AppText>

      {editing ? (
        <>
          <AppInput
            testID="local-item-input"
            label={t('evesense.localItem.edit.textLabel')}
            value={draft}
            onChangeText={setDraft}
            multiline
            autoFocus
          />
          {fields.amount !== undefined && (
            <AppInput
              testID="local-item-amount"
              label={t('evesense.localItem.fields.amount')}
              value={amount}
              keyboardType="number-pad"
              onChangeText={value => setAmount(value.replace(/\D/g, ''))}
            />
          )}
          <AppText style={styles.meta}>
            {t('evesense.localItem.edit.category')}
          </AppText>
          <View style={styles.wrap}>
            {INTENTS.map(value => (
              <AppButton
                key={value}
                testID={`local-item-intent-${value}`}
                title={t(`evesense.router.intents.${value}`)}
                size="sm"
                variant={draftIntent === value ? 'tonal' : 'outline'}
                accessibilityState={{ selected: draftIntent === value }}
                onPress={() => setDraftIntent(value)}
              />
            ))}
          </View>
          {wasSendAttempted(item) && (
            <AppText style={styles.warning}>
              {t('evesense.localItem.edit.resentAsNew')}
            </AppText>
          )}
          <View style={styles.wrap}>
            <AppButton
              testID="local-item-save"
              title={t('evesense.localItem.edit.save')}
              size="sm"
              style={styles.saveButton}
              loading={saving}
              disabled={saving}
              onPress={save}
            />
            <TextLinkButton
              testID="local-item-cancel-edit"
              title={t('common.cancel')}
              onPress={() => setEditing(false)}
            />
          </View>
        </>
      ) : (
        <>
          {photo ? (
            <Image
              testID="local-item-photo"
              source={{ uri: photo }}
              style={styles.photo}
              resizeMode="contain"
              accessibilityLabel={t('evesense.localItem.photo')}
            />
          ) : null}
          <AppText selectable style={styles.body} testID="local-item-text">
            {text || t('evesense.localItem.noText')}
          </AppText>
          {rows.length > 0 && (
            <View style={styles.block}>
              {rows.map((row, index) => (
                <View key={`${row.label}-${index}`} style={styles.fieldRow}>
                  <AppText style={styles.meta}>{row.label}</AppText>
                  <AppText selectable style={styles.fieldValue}>
                    {row.value}
                  </AppText>
                </View>
              ))}
            </View>
          )}
          {files.length > 0 && (
            <View style={styles.block}>
              {files.map(file => (
                <FileRow key={file.id} file={file} />
              ))}
            </View>
          )}
          <ReminderSection itemId={item.id} text={text || item.taskName} />
        </>
      )}

      {message !== '' && (
        <AppText
          accessibilityLiveRegion="polite"
          style={styles.message}
          testID="local-item-message"
        >
          {message}
        </AppText>
      )}

      {!editing && (
        <>
          {sending && (
            <AppText style={styles.warning}>
              {t('evesense.localItem.edit.busy')}
            </AppText>
          )}
          <View style={styles.wrap}>
            <TextLinkButton
              testID="local-item-edit"
              title={t('evesense.localItem.edit.start')}
              icon={Pencil}
              disabled={busy || sending}
              onPress={startEditing}
            />
            <TextLinkButton
              testID="local-item-copy"
              title={t('evesense.localItem.copy')}
              icon={Copy}
              onPress={copy}
            />
            <TextLinkButton
              testID="local-item-share"
              title={t('evesense.localItem.share')}
              icon={Share2}
              onPress={share}
            />
            <TextLinkButton
              testID="local-item-delete"
              title={t('evesense.queue.delete')}
              icon={Trash2}
              disabled={busy}
              onPress={() => onDelete(item)}
            />
          </View>
          {(photo || files.length > 0) && (
            <AppText style={styles.meta}>
              {t('evesense.localItem.textOnly')}
            </AppText>
          )}
          {cloudName ? (
            <AppButton
              testID="local-item-resend"
              title={t('evesense.localItem.resendTo', {
                destination: cloudName,
              })}
              variant="tonal"
              leftIcon={<CloudUpload size={16} color={readableAccentColor(theme)} />}
              disabled={busy || sending}
              onPress={() => onResend(item)}
            />
          ) : (
            <View style={styles.wrap}>
              <AppText style={styles.meta}>
                {t('evesense.queue.noConnection')}
              </AppText>
              <TextLinkButton
                testID="local-item-add-connection"
                title={t('evesense.queue.addConnection')}
                icon={Plus}
                onPress={onAddConnection}
              />
            </View>
          )}
        </>
      )}
    </View>
  );
}
