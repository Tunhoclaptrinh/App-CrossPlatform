import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Smartphone } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import type { AutomationConnection } from '@/types/evesense';
import { formatDate } from '@/utils/formatters';
import { localeTag } from '@/utils/localeTag';
import { createDeviceInfoStyles } from './deviceInfoStyles';

/** First characters of the Gateway device id: enough for an admin to find the row. */
export const shortDeviceId = (deviceId: string) => deviceId.slice(0, 8);

/**
 * "Thiết bị này" (BR-22 / FR-32 on the phone side): the name and id this phone
 * is listed under on the Gateway, so the admin can find and revoke it.
 */
export function DeviceInfo({
  connection,
  testID,
}: {
  connection: Pick<AutomationConnection, 'provider' | 'deviceId' | 'deviceName' | 'pairedAt'>;
  testID?: string;
}) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createDeviceInfoStyles(theme), [theme]);
  if (connection.provider !== 'gateway' || !connection.deviceId) return null;
  const paired = connection.pairedAt && !Number.isNaN(Date.parse(connection.pairedAt))
    ? formatDate(connection.pairedAt, localeTag(i18n.language))
    : null;
  return (
    <View style={styles.box} testID={testID}>
      <View style={styles.titleRow}>
        <Smartphone size={12} color={theme.textSecondary} />
        <AppText style={styles.title}>{t('evesense.device.thisDevice')}</AppText>
      </View>
      <AppText style={styles.name} numberOfLines={1}>
        {connection.deviceName || t('evesense.device.unnamed')}
      </AppText>
      <AppText style={styles.meta}>
        {t('evesense.device.idLabel')}{' '}
        {/* Long-press copies the id (native text selection). */}
        <AppText
          style={styles.id}
          selectable
          testID={testID ? `${testID}-id` : undefined}
          accessibilityLabel={t('evesense.device.idA11y', { id: connection.deviceId })}
        >
          {shortDeviceId(connection.deviceId)}
        </AppText>
      </AppText>
      {paired && (
        <AppText style={styles.meta}>{t('evesense.device.pairedOn', { date: paired })}</AppText>
      )}
    </View>
  );
}
