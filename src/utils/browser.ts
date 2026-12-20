import { Linking, Alert } from 'react-native';
import i18n from '@/i18n';

/**
 * In-App & External Browser Navigation Utilities
 * Mở liên kết an toàn với cơ chế kiểm tra định dạng URL và fallback thân thiện.
 */
export const browserHelper = {
  /**
   * Mở liên kết web an toàn
   */
  async openUrl(url: string): Promise<boolean> {
    if (!url) return false;
    let target = url.trim();
    // Only a bare address gets https://; mailto:, tel: and HTTPS:// keep their scheme.
    if (!/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      target = `https://${target}`;
    }

    try {
      const supported = await Linking.canOpenURL(target);
      if (supported) {
        await Linking.openURL(target);
        return true;
      } else {
        Alert.alert(i18n.t('common.link.unsupportedTitle'), i18n.t('common.link.unsupportedText', { url: target, interpolation: { escapeValue: false } }));
        return false;
      }
    } catch (error) {
      console.error('[browserHelper] Error opening URL:', target, error);
      Alert.alert(i18n.t('common.link.errorTitle'), i18n.t('common.link.errorText'));
      return false;
    }
  },
};
