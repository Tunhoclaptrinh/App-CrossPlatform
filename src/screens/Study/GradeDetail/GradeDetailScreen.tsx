import { Routes } from '@/navigation/routes';
import { useAppData } from '@/context/AppDataContext';
import { useStudyDetail } from '@/hooks/useStudyDetail';
import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppText,
  EmptyState,
} from '@/components';
import { StudyPage } from '@/components/common/StudyPage';

import { getGradeClassification, gradeTotal } from '@/utils/study';
import type { StudyDetailProps } from '@/navigation/types';
import { EntityActions } from '../components/EntityActions';
import { useStudyStyles } from './styles';
export function GradeDetailScreen({
  navigation,
  route,
}: StudyDetailProps<'GradeDetail'>) {
  const { grades: courseGrades, courses: allCourses } = useAppData();
  const findCourse = (id: string) =>
    allCourses.find(course => course.id === id);
  const { t } = useTranslation();
  const { styles } = useStudyStyles();
  const grade = courseGrades.find(g => g.id === route.params.id);
  const course = findCourse(
    grade?.courseId ??
      (route.params.id.startsWith('grade-') ? route.params.id.slice(6) : ''),
  );
  const total = grade ? gradeTotal(grade) : null;
  const classification = getGradeClassification(total);
  useStudyDetail('grades', route.params.id, course?.name, navigation);
  return (
    <StudyPage
      title={course?.name ?? t('study.gradeDetail')}
      onEdit={() =>
        navigation.navigate(Routes.EDITOR, {
          kind: 'grade',
          ...(grade ? { id: grade.id } : { courseId: course?.id }),
        })
      }
      onBack={navigation.goBack}
      scrollable
    >
      {!course ? (
        <EmptyState
          title={t('study.notFound')}
          description={t('study.notFoundBody')}
        />
      ) : !grade ? (
        <EmptyState
          title={t('study.noGrades')}
          actionText={t('study.addGrades')}
          onActionPress={() =>
            navigation.navigate(Routes.EDITOR, {
              kind: 'grade',
              courseId: course.id,
            })
          }
        />
      ) : (
        <>
          <AppCard style={styles.hero}>
            <AppText style={styles.heroCaption}>
              {course.code} · {course.semester}
            </AppText>
            <AppText style={styles.heroName}>{course.name}</AppText>
            <AppText style={styles.heroText}>
              {t('study.credits', { count: course.credits })}
            </AppText>
          </AppCard>
          <AppCard>
            <View style={styles.row}>
              <View style={styles.flex}>
                <AppText style={styles.note}>{t('study.totalScore')}</AppText>
                <AppText style={styles.score}>
                  {total === null ? '—' : `${total.toFixed(2)} / 10`}
                </AppText>
              </View>
              {classification.gpa !== null && (
                <View style={styles.flex}>
                  <AppText style={styles.note}>{t('study.gpa4')}</AppText>
                  <AppText style={styles.score}>
                    {classification.gpa.toFixed(1)} / 4.0
                  </AppText>
                </View>
              )}
            </View>
            <View style={styles.dateRow}>
              <AppBadge
                label={
                  total === null
                    ? t('study.scorePending')
                    : `${t('study.gradeLetter')}: ${classification.letter}`
                }
                variant={classification.variant}
              />
              {classification.rankKey !== 'scorePending' && (
                <AppBadge
                  label={t(`study.${classification.rankKey}`)}
                  variant={classification.variant}
                />
              )}
            </View>
          </AppCard>
          <AppCard>
            {grade.components.map((part, index) => (
              <View key={`${index}-${part.name}`} style={styles.metaRow}>
                <View style={styles.row}>
                  <AppText variant="subtitle">
                    {t(`study.${part.name}`, { defaultValue: part.name })}
                  </AppText>
                  <AppText variant="subtitle">
                    {part.score === null ? '—' : part.score.toFixed(1)}
                  </AppText>
                </View>
                <AppText style={styles.note}>
                  {t('study.weight')}: {Math.round(part.weight * 100)}%
                </AppText>
              </View>
            ))}
          </AppCard>
          <AppText style={styles.note}>{t('study.gradeFormula')}</AppText>
          <AppText style={styles.note}>{t('study.personalGradeNote')}</AppText>
          <AppButton
            title={t('study.courseDetail')}
            variant="tonal"
            onPress={() =>
              navigation.navigate(Routes.COURSE_DETAIL, { id: course.id })
            }
          />
          <EntityActions kind="grade" id={route.params.id} />
        </>
      )}
    </StudyPage>
  );
}
