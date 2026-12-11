import React from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CalendarDays, FileText, MessagesSquare, Package, Receipt, type LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components';
import type { SlashCommand } from '@/services/evesense/captureText';
import type { EveSenseTemplateId } from '@/types/evesense';
import type { ChatStyles } from './styles';

export const TEMPLATE_ICONS: Partial<Record<EveSenseTemplateId, LucideIcon>> = {
  expense_evidence: Receipt,
  inventory: Package,
  calendar: CalendarDays,
  conversation_journal: MessagesSquare,
  document_archive: FileText,
  field_report: AlertTriangle,
};

/** The commands matching what is typed, listed above the composer. */
export const SlashMenu: React.FC<{
  styles: ChatStyles;
  commands: SlashCommand[];
  onPick: (templateId: EveSenseTemplateId) => void;
}> = ({ styles, commands, onPick }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.slashMenu} testID="slash-menu">
      <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled>
        {commands.map((item, index) => {
          const Icon = TEMPLATE_ICONS[item.templateId] ?? FileText;
          const title = t(`evesense.templates.${item.templateId}.title`);
          return (
            <TouchableOpacity
              key={item.command}
              testID={`slash-${item.templateId}`}
              accessibilityRole="button"
              accessibilityLabel={`${item.command}, ${title}`}
              onPress={() => onPick(item.templateId)}
              style={[styles.slashRow, index === 0 && styles.slashRowFirst]}
            >
              <View style={styles.rowIcon}>
                <Icon size={17} color={styles.accent} />
              </View>
              <AppText style={styles.strong}>{item.command}</AppText>
              <AppText style={styles.slashTitle} numberOfLines={1}>{title}</AppText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};
