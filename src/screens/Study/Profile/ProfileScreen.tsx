import { useStudyRefreshOnFocus } from '@/hooks/useStudyRefreshOnFocus';
import { Routes } from '@/navigation/routes';
import { accumulatedCredits } from '@/utils/gpa';
import { useAppData } from '@/context/AppDataContext';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  ChevronRight,
  GraduationCap,
  Pencil,
  Palette,
  Database,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import {
  AppAvatar,
  AppBadge,
  AppButton,
  AppCard,
  AppSegmentedControl,
  AppInput,
  AppSelect,
  AppListItem,
  AppListGroup,
  ThemeStudioModal,
  AppText,
  ConfirmDialog,
} from '@/components';
import { useToast } from '@/components/common/AppToast';
import { StudyPage } from '@/components/common/StudyPage';

import { useAppStore } from '@/hooks/useAppStore';

import {
  getGradeClassification,
  gradeAverage,
  gradeGpaAverage,
  gradeTotal,
  studentEditSchema,
} from '@/utils/study';
import type { StudentEdit } from '@/types/study';
import type { StudyTabProps } from '@/navigation/types';
import { useStudyStyles } from './styles';

export function ProfileScreen({
  navigation,
  mode,
}: StudyTabProps<'Profile'> & { mode?: 'edit' | 'grades' }) {
  useStudyRefreshOnFocus(navigation);
  const { courses: allCourses, grades: courseGrades } = useAppData();
  const [semester, setSemester] = useState('all');
  const visibleCourses = allCourses.filter(
    c => semester === 'all' || c.semester === semester,
  );
  const visibleGrades = courseGrades.filter(g =>
    visibleCourses.some(c => c.id === g.courseId),
  );
  const findCourse = (id: string) =>
    allCourses.find(course => course.id === id);
  const { t } = useTranslation();
  const { styles, theme, isGlassTheme } = useStudyStyles();
  const profile = useAppStore(s => s.studentProfile);
  const update = useAppStore(s => s.updateStudentProfile);
  const language = useAppStore(s => s.language);
  const setLanguage = useAppStore(s => s.setLanguage);
  const [studioOpen, setStudioOpen] = useState(false);
  const remoteEnabled = useAppStore(s => s.studyRemote.enabled);
  const pending = useAppStore(s =>
    s.studyRemote.outbox.some(a => a.resource === 'students'),
  );
  const [editing, setEditing] = useState(mode === 'edit');
  const [draft, setDraft] = useState<StudentEdit>(profile);
  const [errors, setErrors] = useState<
    Partial<Record<keyof StudentEdit, string>>
  >({});
  const [saving, setSaving] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const toast = useToast();
  useEffect(() => {
    if (!editing) setDraft({ ...profile });
  }, [profile, editing]);
  const change = (key: keyof StudentEdit, value: string) => {
    setDraft(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: undefined }));
  };
  const save = async () => {
    const result = studentEditSchema.safeParse(draft);
    if (!result.success) {
      const next: Partial<Record<keyof StudentEdit, string>> = {};
      result.error.issues.forEach(issue => {
        next[issue.path[0] as keyof StudentEdit] = t(`study.${issue.message}`);
      });
      setErrors(next);
      return;
    }
    setSaving(true);
    try {
      await update(result.data);
      setEditing(false);
      if (mode === 'edit') navigation.goBack();
      toast.success(t('study.saved'));
    } catch {
      toast.error(t('study.saveError'));
    } finally {
      setSaving(false);
    }
  };
  const cancel = () => {
    const dirty = (Object.keys(draft) as (keyof StudentEdit)[]).some(
      key => draft[key] !== profile[key],
    );
    if (dirty) setConfirmCancel(true);
    else {
      if (mode === 'edit') navigation.goBack();
      setEditing(false);
      setErrors({});
    }
  };
  const average = gradeAverage(visibleGrades, visibleCourses);
  const gpa = gradeGpaAverage(visibleGrades, visibleCourses);
  return (
    <StudyPage
      title={
        mode === 'edit'
          ? t('study.editProfile')
          : mode === 'grades'
          ? t('study.results')
          : t('study.profileTitle')
      }
      onBack={mode ? navigation.goBack : undefined}
      subtitle={t('study.studentHeading')}
      scrollable
    >
      {pending && <AppBadge label="Chưa đồng bộ" variant="warning" />}
      {mode !== 'grades' && (
        <>
          <AppCard style={styles.hero}>
            <View style={styles.row}>
              <AppAvatar name={profile.fullName} size="lg" />
              <GraduationCap size={32} color={styles.heroText.color} />
            </View>
            <AppText style={styles.heroName}>{profile.fullName}</AppText>
            <AppText style={styles.heroCaption}>
              {profile.studentId} · {profile.className}
            </AppText>
          </AppCard>
          <AppCard>
            <View style={styles.sectionHeader}>
              <AppText style={styles.sectionHeading}>
                {t('study.personalInfo')}
              </AppText>
              {!editing && (
                <AppButton
                  title={t('study.editProfile')}
                  accessibilityLabel={t('study.editProfile')}
                  variant="ghost"
                  size="sm"
                  leftIcon={<Pencil size={16} color={theme.primary} />}
                  onPress={() => {
                    if (remoteEnabled) navigation.navigate(Routes.EDIT_PROFILE);
                    else {
                      setErrors({});
                      setEditing(true);
                    }
                  }}
                />
              )}
            </View>
            <View style={styles.metaRow}>
              <AppText style={styles.note}>{t('study.studentId')}</AppText>
              <AppText style={styles.metaValue}>{profile.studentId}</AppText>
            </View>
            <View style={styles.metaRow}>
              <AppText style={styles.note}>
                {t('study.className')} · {t('study.major')}
              </AppText>
              <AppText style={styles.metaValue}>
                {profile.className} · {profile.major}
              </AppText>
            </View>
            {editing ? (
              <View style={styles.section}>
                {(['studentId', 'className', 'major'] as const).map(key => (
                  <AppInput
                    key={key}
                    label={t(`study.${key}`)}
                    accessibilityLabel={t(`study.${key}`)}
                    value={draft[key] ?? ''}
                    onChangeText={value => change(key, value)}
                    editable={!saving}
                    maxLength={key === 'major' ? 120 : 80}
                  />
                ))}
                <AppInput
                  label={t('study.fullName')}
                  accessibilityLabel={t('study.fullName')}
                  value={draft.fullName}
                  onChangeText={v => change('fullName', v)}
                  error={errors.fullName}
                  maxLength={80}
                  autoComplete="name"
                  editable={!saving}
                />
                <AppInput
                  label={t('study.email')}
                  accessibilityLabel={t('study.email')}
                  value={draft.email}
                  onChangeText={v => change('email', v)}
                  error={errors.email}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  maxLength={254}
                  editable={!saving}
                />
                <AppInput
                  label={t('study.phone')}
                  accessibilityLabel={t('study.phone')}
                  value={draft.phone}
                  onChangeText={v => change('phone', v)}
                  error={errors.phone}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  maxLength={16}
                  editable={!saving}
                />
                <AppText style={styles.note}>{t('study.editHint')}</AppText>
                <View style={styles.editActions}>
                  <AppButton
                    title={t('study.save')}
                    fullWidth
                    onPress={save}
                    loading={saving}
                  />
                  <AppButton
                    title={t('study.cancel')}
                    fullWidth
                    onPress={cancel}
                    variant="outline"
                    disabled={saving}
                  />
                </View>
              </View>
            ) : (
              (['fullName', 'email', 'phone'] as const).map(key => (
                <View key={key} style={styles.metaRow}>
                  <AppText style={styles.note}>{t(`study.${key}`)}</AppText>
                  <AppText selectable style={styles.metaValue}>
                    {profile[key]}
                  </AppText>
                </View>
              ))
            )}
          </AppCard>
        </>
      )}
      {mode !== 'edit' && (
        <>
          <View style={styles.section}>
            {!mode && (
              <AppButton
                title="Xem bảng điểm theo học kỳ"
                variant="tonal"
                onPress={() => navigation.navigate(Routes.GRADE_LIST)}
              />
            )}
            <AppText style={styles.sectionHeading}>
              {t('study.results')}
            </AppText>
            <AppSelect
              label="Học kỳ kết quả"
              value={semester}
              onSelect={setSemester}
              options={[
                { value: 'all', label: 'Tất cả học kỳ' },
                ...Array.from(new Set(allCourses.map(c => c.semester))).map(
                  value => ({ value, label: value }),
                ),
              ]}
            />
            <AppText>
              {accumulatedCredits(visibleGrades, visibleCourses)} tín chỉ tích
              lũy
            </AppText>
            <AppCard>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText style={styles.note}>{t('study.average')}</AppText>
                  <AppText style={styles.score}>
                    {average?.toFixed(2) ?? '—'} / 10
                  </AppText>
                </View>
                <View style={styles.flex}>
                  <AppText style={styles.note}>{t('study.gpa4')}</AppText>
                  <AppText style={styles.score}>
                    {gpa?.toFixed(2) ?? '—'} / 4.0
                  </AppText>
                </View>
              </View>
              <AppText style={styles.note}>{t('study.averageNote')}</AppText>
            </AppCard>
            {visibleCourses
              .map(
                row =>
                  courseGrades.find(grade => grade.courseId === row.id) ?? {
                    id: `grade-${row.id}`,
                    courseId: row.id,
                    components: [],
                  },
              )
              .map(grade => {
                const course = findCourse(grade.courseId);
                if (!course) return null;
                const total = gradeTotal(grade);
                const classification = getGradeClassification(total);
                return (
                  <AppCard
                    key={grade.id}
                    onPress={() =>
                      navigation.navigate(Routes.GRADE_DETAIL, { id: grade.id })
                    }
                    style={styles.gradeRow}
                  >
                    <View style={styles.row}>
                      <View style={styles.flex}>
                        <AppText variant="caption" color={theme.primary}>
                          {course.code} · {course.semester}
                        </AppText>
                        <AppText variant="subtitle">{course.name}</AppText>
                      </View>
                      <ChevronRight size={18} color={theme.textSecondary} />
                    </View>
                    <View style={styles.dateRow}>
                      <AppBadge
                        size="sm"
                        label={t('study.credits', { count: course.credits })}
                        variant="neutral"
                      />
                      <AppBadge
                        size="sm"
                        label={
                          total === null
                            ? t('study.scorePending')
                            : `${total.toFixed(2)} / 10 (${
                                classification.letter
                              })`
                        }
                        variant={classification.variant}
                      />
                      {classification.rankKey !== 'scorePending' && (
                        <AppBadge
                          size="sm"
                          label={t(`study.${classification.rankKey}`)}
                          variant={classification.variant}
                        />
                      )}
                    </View>
                  </AppCard>
                );
              })}
            <AppText style={styles.note}>
              {t('study.personalGradeNote')}
            </AppText>
          </View>
          <AppListGroup title={t('study.settings')}>
            <AppListItem
              title={t('study.customizeAppearance')}
              subtitle={t('study.appearanceHint')}
              leading={<Palette color={theme.primary} />}
              onPress={() => setStudioOpen(true)}
            />
            <AppListItem
              title={t('study.dataTools')}
              subtitle={t('study.dataToolsHint')}
              leading={<Database color={theme.primary} />}
              onPress={() => navigation.navigate(Routes.DATA_TOOLS)}
            />
            <View style={styles.settingsControl}>
              <AppText style={styles.note}>{t('study.language')}</AppText>
              <AppSegmentedControl
                value={language}
                onChange={setLanguage}
                variant={isGlassTheme ? 'glass' : 'standard'}
                options={[
                  { value: 'vi' as const, label: 'Tiếng Việt' },
                  { value: 'en' as const, label: 'English' },
                ]}
              />
            </View>
          </AppListGroup>
        </>
      )}
      {studioOpen && (
        <ThemeStudioModal visible onClose={() => setStudioOpen(false)} />
      )}
      <ConfirmDialog
        visible={confirmCancel}
        title={t('study.unsavedTitle')}
        message={t('study.unsavedBody')}
        confirmText={t('study.discard')}
        cancelText={t('study.stay')}
        onConfirm={() => {
          setConfirmCancel(false);
          if (mode === 'edit') navigation.goBack();
          setEditing(false);
          setErrors({});
        }}
        onCancel={() => setConfirmCancel(false)}
        destructive
      />
    </StudyPage>
  );
}
