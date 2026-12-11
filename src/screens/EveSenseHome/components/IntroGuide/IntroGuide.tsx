import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  Camera,
  MessageSquare,
  Mic,
  Share2,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from 'lucide-react-native';
import { AppButton, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { remindersSupported } from '@/services/device/reminders';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { JadeRabbit } from '@/screens/EveSenseShared/appearance';
import { createIntroStyles } from './styles';

export interface IntroGuideProps {
  visible: boolean;
  /** Finished or skipped; either way it is not shown again. */
  onDone: () => void;
}

interface Page {
  id: 'welcome' | 'ways' | 'storage' | 'connect' | 'more';
  icon?: LucideIcon;
  rows?: { id: string; icon: LucideIcon }[];
}

/** First-run introduction: a few short pages, skippable at any point. */
export const IntroGuide: React.FC<IntroGuideProps> = ({ visible, onDone }) => {
  const { t } = useTranslation();
  const { theme, isDark, reduceMotion } = useThemeMode();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createIntroStyles(theme, insets, isDark), [theme, insets, isDark]);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (visible) setStep(0);
  }, [visible]);

  // Sharing in and reminders exist on Android only: never promise them elsewhere.
  const extras = [
    ...(Platform.OS === 'android' ? [{ id: 'share', icon: Share2 }] : []),
    ...(remindersSupported() ? [{ id: 'remind', icon: Bell }] : []),
  ];
  const pages: Page[] = [
    { id: 'welcome' },
    {
      id: 'ways',
      rows: [
        { id: 'photo', icon: Camera },
        { id: 'voice', icon: Mic },
        { id: 'text', icon: MessageSquare },
      ],
    },
    { id: 'storage', icon: ShieldCheck },
    { id: 'connect', icon: Workflow },
    ...(extras.length ? [{ id: 'more' as const, rows: extras }] : []),
  ];
  const index = Math.min(step, pages.length - 1);
  const page = pages[index];
  const last = index === pages.length - 1;
  const Icon = page.icon;

  return (
    <Modal
      visible={visible}
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={() => (index > 0 ? setStep(index - 1) : onDone())}
    >
      <View style={styles.root} testID="intro-guide">
        <View style={styles.header}>
          <AppText style={styles.count}>
            {t('evesense.intro.step', { current: index + 1, total: pages.length })}
          </AppText>
          <TextLinkButton testID="intro-skip" title={t('evesense.intro.skip')} onPress={onDone} />
        </View>

        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
          {page.id === 'welcome' && <JadeRabbit size={140} orbColor={theme.primary} />}
          {Icon ? (
            <View style={styles.badge}>
              <Icon size={36} color={theme.primary} />
            </View>
          ) : null}
          <AppText accessibilityRole="header" style={styles.title}>
            {t(`evesense.intro.${page.id}.title`)}
          </AppText>
          <AppText style={styles.text}>{t(`evesense.intro.${page.id}.text`)}</AppText>
          {page.rows?.map(row => (
            <View key={row.id} style={styles.row}>
              <View style={styles.rowIcon}>
                <row.icon size={20} color={theme.primary} />
              </View>
              <AppText style={styles.rowText}>{t(`evesense.intro.rows.${row.id}`)}</AppText>
            </View>
          ))}
        </ScrollView>

        <View style={styles.dots} importantForAccessibility="no-hide-descendants">
          {pages.map((item, position) => (
            <View key={item.id} style={[styles.dot, position === index && styles.dotActive]} />
          ))}
        </View>
        <AppButton
          testID="intro-next"
          title={t(last ? 'evesense.intro.start' : 'evesense.intro.next')}
          onPress={() => (last ? onDone() : setStep(index + 1))}
        />
        <View style={styles.back}>
          {index > 0 && (
            <TextLinkButton testID="intro-back" title={t('evesense.intro.back')} onPress={() => setStep(index - 1)} />
          )}
        </View>
      </View>
    </Modal>
  );
};
