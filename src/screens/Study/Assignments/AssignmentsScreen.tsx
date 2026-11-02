import { useStudyRefreshOnFocus } from '@/hooks/useStudyRefreshOnFocus';
import { Routes } from '@/navigation/routes';
import { useAppData } from '@/context/AppDataContext';
import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppSegmentedControl, AppSelect, EmptyState } from '@/components';
import { StudyPage } from '@/components/common/StudyPage';
import AssignmentCard from '../components/AssignmentCard';

import { useAppStore } from '@/hooks/useAppStore';
import { useStudyClock } from '@/hooks/useStudyClock';
import { selectAssignments } from '@/utils/study';
import type { AssignmentFilter } from '@/types/study';
import type { StudyTabProps } from '@/navigation/types';
import { useStudyStyles } from './styles';
export function AssignmentsScreen({
  navigation,
}: StudyTabProps<'Assignments'>) {
  useStudyRefreshOnFocus(navigation);
  const {
    assignments: allAssignments,
    courses: allCourses,
    refresh: refreshStudy,
  } = useAppData();
  const refreshing = useAppStore(s => s.studyRemote.refreshing);
  const { t } = useTranslation();
  const { styles, isGlassTheme } = useStudyStyles();
  const completion = useAppStore(s => s.assignmentCompletion);
  const [filter, setFilter] = useState<AssignmentFilter>('pending');
  const [courseId, setCourseId] = useState('all');
  const now = useStudyClock();
  const items = useMemo(
    () =>
      selectAssignments(
        allAssignments,
        completion,
        filter,
        courseId === 'all' ? undefined : courseId,
        now,
      ),
    [completion, filter, courseId, allAssignments, now],
  );
  return (
    <StudyPage
      title={t('study.assignments')}
      onAdd={() =>
        navigation.navigate(Routes.ASSIGNMENT_FORM, { kind: 'assignment' })
      }
      subtitle={t('study.progressLabel', {
        done: selectAssignments(allAssignments, completion, 'completed').length,
        total: allAssignments.length,
      })}
    >
      {({ contentContainerStyle, scrollIndicatorInsets }) => (
        <FlatList
          refreshing={refreshing}
          onRefresh={refreshStudy}
          ListHeaderComponent={
            <View style={styles.filters}>
              <AppSegmentedControl<AssignmentFilter>
                value={filter}
                onChange={setFilter}
                variant={isGlassTheme ? 'glass' : 'standard'}
                options={[
                  { value: 'all', label: t('study.all') },
                  { value: 'pending', label: t('study.pendingShort') },
                  { value: 'completed', label: t('study.completedShort') },
                  { value: 'overdue', label: t('study.overdue') },
                ]}
              />
              <AppSelect
                label={t('study.courseFilter')}
                value={courseId}
                onSelect={setCourseId}
                options={[
                  { label: t('study.allCourses'), value: 'all' },
                  ...allCourses.map(c => ({
                    label: c.name,
                    value: c.id,
                  })),
                ]}
              />
            </View>
          }
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={[styles.list, contentContainerStyle]}
          contentInsetAdjustmentBehavior="never"
          scrollIndicatorInsets={scrollIndicatorInsets}
          renderItem={({ item }) => (
            <AssignmentCard
              assignment={item}
              now={now}
              editable
              onPress={() =>
                navigation.navigate(Routes.ASSIGNMENT_DETAIL, {
                  id: item.id,
                })
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title={t('study.noAssignments')}
              description={t('study.noAssignmentsBody')}
              actionText={t('study.clearFilters')}
              onActionPress={() => {
                setFilter('all');
                setCourseId('all');
              }}
            />
          }
        />
      )}
    </StudyPage>
  );
}
