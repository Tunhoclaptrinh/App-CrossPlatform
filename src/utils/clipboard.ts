import Clipboard from '@react-native-clipboard/clipboard';
import { haptics } from './haptics';


/**
 * Native system clipboard with haptic feedback. Requires a rebuilt native app.
 */
export const clipboardHelper = {
  /**
   * Sao chép nội dung văn bản
   */
  async setString(text: string): Promise<boolean> {
    Clipboard.setString(text);
    haptics.light();
    return true;
  },

  /**
   * Alias ngắn gọn cho setString
   */
  async copy(text: string): Promise<boolean> {
    return this.setString(text);
  },

  /**
   * Lấy nội dung đã sao chép gần nhất
   */
  async getString(): Promise<string> {
    return Clipboard.getString();
  },
};
