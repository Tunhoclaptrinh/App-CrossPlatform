import {
  CalendarDays,
  FolderArchive,
  MessageSquare,
  Package,
  Receipt,
  ShieldAlert,
} from 'lucide-react-native';
import { Palette } from '@/constants';
import type { EveSenseTemplateId } from '@/types/evesense';

/** Brand colour for each template category, shared by tiles, widgets and heroes. */
export const CATEGORY_COLORS: Record<string, string> = {
  expense: Palette.primary[600],
  inventory: Palette.emerald[600],
  calendar: Palette.violet[600],
  archive: Palette.amber[600],
};

export function templatePresentation(id: EveSenseTemplateId) {
  switch (id) {
    case 'expense':
    case 'expense_evidence':
      return { Icon: Receipt, category: 'expense' };
    case 'inventory':
      return { Icon: Package, category: 'inventory' };
    case 'calendar':
      return { Icon: CalendarDays, category: 'calendar' };
    case 'conversation_journal':
      return { Icon: MessageSquare, category: 'archive' };
    case 'document_archive':
      return { Icon: FolderArchive, category: 'archive' };
    case 'field_report':
      return { Icon: ShieldAlert, category: 'archive' };
  }
}
