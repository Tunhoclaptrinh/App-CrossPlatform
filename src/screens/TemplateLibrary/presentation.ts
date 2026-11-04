import {
  CalendarDays,
  FolderArchive,
  MessageSquare,
  Package,
  Receipt,
  ShieldAlert,
} from 'lucide-react-native';
import type { EveSenseTemplateId } from '@/types/evesense';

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
