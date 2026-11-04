import React, { useMemo, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight,
  Sparkles,
  Cpu,
  Bot,
  Zap,
  Copy,
} from 'lucide-react-native';
import {
  AppBadge,
  AppCard,
  AppChip,
  AppScreenLayout,
  AppText,
  EmptyState,
} from '@/components';
import { BorderRadius } from '@/constants';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { templatePresentation } from './presentation';
import { useThemeMode, useToast } from '@/hooks';
import { clipboardHelper } from '@/utils';
import { haptics } from '@/utils/haptics';
import type { TemplateLibraryScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

interface AutomationBlueprintItem {
  id: string;
  name: string;
  description: string;
  badges: string[];
  color: string;
  filename: string;
}

const AUTOMATION_BLUEPRINTS: AutomationBlueprintItem[] = [
  {
    id: 'bp-01',
    name: '01. Gemini Smart Expense Copilot',
    description: 'Trợ lý AI Gemini bóc tách hóa đơn, lọc bỏ Ping sạch sẽ, đối soát VAT 8% và ghi vào Google Sheets.',
    badges: ['Gemini AI', 'Google Sheets', 'Lọc sạch Ping'],
    color: '#2563EB',
    filename: '01_gemini_smart_expense_copilot.json',
  },
  {
    id: 'bp-02',
    name: '02. Gemini Vision & Drive Assistant',
    description: 'Nhận ảnh hóa đơn đính kèm từ điện thoại, upload Google Drive và phân tích thị giác.',
    badges: ['Google Drive', 'Gemini Vision', 'Đính kèm ảnh'],
    color: '#059669',
    filename: '02_gemini_vision_drive_catalog.json',
  },
  {
    id: 'bp-03',
    name: '03. Field Incident Safety Copilot',
    description: 'Lắc máy phát hiện sự cố, Gemini đánh giá rủi ro và gửi Gmail khẩn cấp kèm checklist an toàn.',
    badges: ['Gmail Alert', 'Cảm biến lắc', 'Risk Analysis'],
    color: '#D97706',
    filename: '03_field_incident_gemini_copilot.json',
  },
  {
    id: 'bp-04',
    name: '04. Conversational AI Assistant',
    description: 'Trợ lý ảo đối thoại 2 chiều hỏi đáp trực tiếp qua Webhook với lịch sử ngữ cảnh.',
    badges: ['2-Way Chat', 'Interactive Q&A', 'Trợ lý số'],
    color: '#7C3AED',
    filename: '04_conversational_ai_chat.json',
  },
];

export const TemplateLibraryScreen: React.FC<TemplateLibraryScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const toast = useToast();
  const styles = createStyles(theme);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const blueprints = useMemo(() => [...AUTOMATION_BLUEPRINTS, {
    id: 'bp-05',
    name: '05. Gemini Universal Intent Router',
    description: t('evesense.router.blueprintDescription'),
    badges: ['Auto Detect', 'Sheets · Calendar', 'Drive · Slack'],
    color: theme.primary,
    filename: '05_gemini_universal_multimodal_router.json',
  }, {
    id: 'bp-06', name: '06. Expense Evidence · Drive + Sheets',
    description: t('evesense.archive.blueprintDescription'), badges: ['Drive', 'Sheets', 'Opt-in'],
    color: theme.primary, filename: '06_expense_evidence_drive_sheets.json',
  }], [t, theme.primary]);

  const CATEGORY_CHIPS = useMemo(
    () => [
      { id: 'all', label: t('common.all', 'Tất cả') },
      { id: 'expense', label: 'Chi tiêu' },
      { id: 'inventory', label: 'Kiểm kê' },
      { id: 'calendar', label: 'Lịch hẹn' },
      { id: 'archive', label: t('evesense.archive.category') },
      { id: 'blueprints', label: 'Make.com AI' },
    ],
    [t],
  );

  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) return EVE_SENSE_TEMPLATES;
    const q = searchQuery.toLowerCase().trim();
    return EVE_SENSE_TEMPLATES.filter(
      template =>
        t(`evesense.templates.${template.id}.title`).toLowerCase().includes(q) ||
        t(`evesense.templates.${template.id}.summary`).toLowerCase().includes(q),
    );
  }, [searchQuery, t]);

  const displayedTemplates = useMemo(() => {
    if (selectedCategory === 'blueprints') return [];
    if (selectedCategory === 'all') return filteredTemplates;
    return filteredTemplates.filter(tpl => templatePresentation(tpl.id).category === selectedCategory);
  }, [filteredTemplates, selectedCategory]);

  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentBottomInset}
      header={{
        title: t('evesense.templatesTitle'),
        subtitle: `${filteredTemplates.length} ${t('evesense.templatesAvailable')}`,
        searchable: true,
        isSearching,
        onSearchToggle: setIsSearching,
        searchValue: searchQuery,
        onSearchChange: setSearchQuery,
        searchPlaceholder: t('evesense.searchTemplates'),
      }}
    >
      {/* Category Filter Chips */}
      <ScrollView
        horizontal
        style={styles.categoryRail}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryChipsScroll}
      >
        {CATEGORY_CHIPS.map(chip => (
          <AppChip
            key={chip.id}
            label={chip.label}
            selected={selectedCategory === chip.id}
            size="sm"
            onPress={() => {
              haptics.selection();
              setSelectedCategory(chip.id);
            }}
          />
        ))}
      </ScrollView>

      <AppText color={theme.textSecondary}>
        {t('evesense.libraryIntro')}
      </AppText>
      {displayedTemplates.length === 0 && selectedCategory !== 'blueprints' ? (
        <EmptyState
          size="sm"
          title={t('evesense.noTemplatesFound')}
          description={t('evesense.tryDifferentSearch')}
          actionText={t('evesense.clearSearch')}
          borderRadius={BorderRadius.pill}
          onActionPress={() => setSearchQuery('')}
        />
      ) : (
        displayedTemplates.map(template => {
          const { Icon, category } = templatePresentation(template.id);
          const iconColor = theme.primary;
          const badgeStyle =
            category === 'expense'
              ? styles.flatIconBadgeExpense
              : category === 'inventory'
              ? styles.flatIconBadgeInventory
              : styles.flatIconBadgeCalendar;
          return (
            <AppCard
              key={template.id}
              surface="theme"
              variant="glass"
              shadow="sm"
              padding="base"
              accessibilityLabel={t('evesense.viewNamedTemplate', {
                name: t(`evesense.templates.${template.id}.title`),
              })}
              testID={`view-template-${template.id}`}
              onPress={() =>
                navigation.navigate('TemplateDetails', {
                  templateId: template.id,
                })
              }
            >
              <View style={styles.templateCardRow}>
                <View style={[styles.flatIconBadge, badgeStyle]}>
                  <Icon size={20} color={iconColor} strokeWidth={2} />
                </View>
                <View style={styles.templateCardContent}>
                  <AppText style={styles.templateCardTitle} numberOfLines={2}>
                    {t(`evesense.templates.${template.id}.title`)}
                  </AppText>
                  <AppText
                    style={styles.templateCardSummary}
                    color={theme.textSecondary}
                    numberOfLines={2}
                  >
                    {t(`evesense.templates.${template.id}.summary`)}
                  </AppText>
                  <View style={styles.badgeRow}>
                    <AppBadge
                      label={t(
                        template.defaults.archive
                          ? 'evesense.archive.templateBadge'
                          : template.handler === 'gateway'
                          ? 'evesense.automationReady'
                          : 'evesense.deviceOnly',
                      )}
                      variant={
                        template.handler === 'gateway'
                          ? 'primary'
                          : 'neutral'
                      }
                      size="sm"
                      shape="pill"
                    />
                  </View>
                </View>
                <ChevronRight
                  size={18}
                  color={theme.textSecondary}
                  opacity={0.5}
                />
              </View>
            </AppCard>
          );
        })
      )}

      {/* KHO BLUEPRINTS TỰ ĐỘNG HÓA CHO MAKE.COM */}
      {(selectedCategory === 'all' || selectedCategory === 'blueprints') && (
        <View style={styles.blueprintSection}>
          <View style={styles.blueprintHeaderRow}>
            <View style={styles.blueprintHeaderTitle}>
              <Sparkles size={16} color={theme.primary} strokeWidth={2.2} />
              <AppText variant="h3" numberOfLines={1} style={styles.blueprintTitleText}>
                {t('evesense.automationBlueprintsTitle', 'Kho Kịch Bản Make.com')}
              </AppText>
            </View>
            <AppBadge
              label={t('evesense.router.blueprintCount', { count: blueprints.length })}
              variant="neutral"
              size="sm"
              shape="pill"
            />
          </View>
          <AppText color={theme.textSecondary} style={styles.templateCardSummary}>
            {t(
              'evesense.blueprintsIntro',
              'Các kịch bản tự động hóa sẵn sàng Import vào Make.com với 1 click (nằm trong thư mục deploy/make/workflows/).',
            )}
          </AppText>

          {blueprints.map(bp => (
            <AppCard
              key={bp.id}
              surface="theme"
              variant="glass"
              shadow="sm"
              padding="base"
              onPress={() => {
                const path = `deploy/make/workflows/${bp.filename}`;
                clipboardHelper.copy(path);
                toast.show('success', t('evesense.blueprintCopied', 'Đã sao chép đường dẫn kịch bản vào bộ nhớ tạm!'));
              }}
            >
              <View style={styles.blueprintCardRow}>
                <View
                  style={[
                    styles.flatIconBadge,
                    {
                      backgroundColor: `${bp.color}15`,
                      borderColor: `${bp.color}35`,
                    },
                  ]}
                >
                  {bp.id === 'bp-01' ? (
                    <Bot size={20} color={bp.color} strokeWidth={2} />
                  ) : bp.id === 'bp-02' ? (
                    <Sparkles size={20} color={bp.color} strokeWidth={2} />
                  ) : bp.id === 'bp-03' ? (
                    <Zap size={20} color={bp.color} strokeWidth={2} />
                  ) : (
                    <Cpu size={20} color={bp.color} strokeWidth={2} />
                  )}
                </View>
                <View style={styles.templateCardContent}>
                  <View style={styles.blueprintCardHeader}>
                    <AppText style={styles.templateCardTitle} numberOfLines={1}>
                      {bp.name}
                    </AppText>
                    <Copy size={14} color={theme.textSecondary} strokeWidth={2} />
                  </View>
                  <AppText
                    style={styles.templateCardSummary}
                    color={theme.textSecondary}
                    numberOfLines={2}
                  >
                    {bp.description}
                  </AppText>
                  <View style={styles.blueprintBadgeRow}>
                    {bp.badges.map((b, idx) => (
                      <AppBadge
                        key={idx}
                        label={b}
                        variant="info"
                        size="sm"
                        shape="pill"
                      />
                    ))}
                  </View>
                  <AppText style={styles.blueprintFilenameText}>
                    📁 deploy/make/workflows/{bp.filename}
                  </AppText>
                </View>
              </View>
            </AppCard>
          ))}
        </View>
      )}
    </AppScreenLayout>
  );
};
