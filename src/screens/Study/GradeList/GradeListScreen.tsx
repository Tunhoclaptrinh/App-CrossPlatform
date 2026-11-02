import { useStudyRefreshOnFocus } from '@/hooks/useStudyRefreshOnFocus';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { AppCard, AppSelect, AppText, EmptyState } from '@/components';
import { StudyPage } from '@/components/common/StudyPage';
import { useAppData } from '@/context/AppDataContext';
import { useAppStore } from '@/hooks/useAppStore';
import { Routes } from '@/navigation/routes';
import type { RootStackParamList } from '@/navigation/types';
import { gradeTotal } from '@/utils/study';
import { accumulatedCredits, calcGpa } from '@/utils/gpa';
import GradeListItem from './GradeListItem';
import { useStudyStyles } from './styles';

export default function GradeListScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'GradeList'>) {
  useStudyRefreshOnFocus(navigation);
  const { courses, grades, refresh: refreshStudy } = useAppData();
  const { t } = useTranslation();
  const { styles } = useStudyStyles();
  const refreshing = useAppStore(s => s.studyRemote.refreshing);
  const [semester, setSemester] = useState('all');
  const rows = useMemo(
    () =>
      grades.flatMap(grade => {
        const course = courses.find(c => c.id === grade.courseId);
        return course && (semester === 'all' || course.semester === semester)
          ? [{ grade, course }]
          : [];
      }),
    [courses, grades, semester],
  );
  const visibleGrades = rows.map(row => row.grade);
  const gpa = calcGpa(visibleGrades, courses);
  const openGrade = useCallback(
    (id: string) => navigation.navigate(Routes.GRADE_DETAIL, { id }),
    [navigation],
  );
  return (
    <StudyPage
      title={t('study.results')}
      subtitle={t('study.gradeListSubtitle')}
      onBack={navigation.goBack}
    >
      {({ contentContainerStyle, scrollIndicatorInsets }) => (
        <FlatList
          data={rows}
          keyExtractor={row => row.grade.id}
          refreshing={refreshing}
          onRefresh={refreshStudy}
          contentContainerStyle={[styles.list, contentContainerStyle]}
          scrollIndicatorInsets={scrollIndicatorInsets}
          ListHeaderComponent={
            <View style={styles.filters}>
              <AppSelect
                label={t('study.gradeSemester')}
                value={semester}
                onSelect={setSemester}
                options={[
                  { value: 'all', label: t('study.allSemesters') },
                  ...Array.from(new Set(courses.map(c => c.semester))).map(
                    value => ({ value, label: value }),
                  ),
                ]}
              />
              <AppCard style={styles.stack}>
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppText style={styles.note}>{t('study.gpa4')}</AppText>
                    <AppText style={styles.score}>
                      {gpa?.toFixed(2) ?? '—'}
                    </AppText>
                  </View>
                  <View style={styles.flex}>
                    <AppText style={styles.note}>
                      {t('study.earnedCreditsLabel')}
                    </AppText>
                    <AppText style={styles.score}>
                      {accumulatedCredits(visibleGrades, courses)}
                    </AppText>
                  </View>
                </View>
                <AppText style={styles.note}>
                  {t('study.gpaCoverage', {
                    completed: visibleGrades.filter(g => gradeTotal(g) !== null)
                      .length,
                    total: visibleGrades.length,
                  })}
                </AppText>
              </AppCard>
            </View>
          }
          renderItem={({ item }) => (
            <GradeListItem {...item} onPress={openGrade} />
          )}
          ListEmptyComponent={
            <EmptyState
              title={t('study.noGrades')}
              description={t('study.noGradesBody')}
              actionText={t('study.clearFilters')}
              onActionPress={() => setSemester('all')}
            />
          }
        />
      )}
    </StudyPage>
  );
}
