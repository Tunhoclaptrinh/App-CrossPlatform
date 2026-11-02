import { readableAccentColor } from '@/utils/colorContrast';
import React from 'react';
import { View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBadge, AppCard, AppText } from '@/components';
import type { Course, CourseGrade } from '@/types/study';
import { gradeTotal, getGradeClassification } from '@/utils/study';
import { useStudyStyles } from './styles';

/** Required: selected grade, its course, and callback receiving the grade ID. */
function GradeListItem({
  grade,
  course,
  onPress,
}: {
  grade: CourseGrade;
  course: Course;
  onPress: (id: string) => void;
}) {
  const { styles, theme } = useStudyStyles();
  const { t } = useTranslation();
  const total = gradeTotal(grade);
  const classification = getGradeClassification(total);
  return (
    <AppCard style={styles.gradeRow} onPress={() => onPress(grade.id)}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <AppText variant="caption" color={readableAccentColor(theme)}>
            {course.code} · {course.semester}
          </AppText>
          <AppText variant="subtitle">{course.name}</AppText>
        </View>
        <ChevronRight size={20} color={theme.textSecondary} />
      </View>
      <View style={styles.dateRow}>
        <AppBadge
          label={t('study.credits', { count: course.credits })}
          variant="neutral"
        />
        <AppBadge
          label={
            total === null
              ? t('study.scorePending')
              : `${total.toFixed(2)} / 10 · ${classification.letter}`
          }
          variant={classification.variant}
        />
      </View>
    </AppCard>
  );
}
export default React.memo(GradeListItem);
