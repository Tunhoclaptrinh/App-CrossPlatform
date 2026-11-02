import { useStudyRefreshOnFocus } from '@/hooks/useStudyRefreshOnFocus';
import { Routes } from '@/navigation/routes';
import { useAppData } from '@/context/AppDataContext';
import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppSegmentedControl,
  AppSearchBar,
  AppSelect,
  EmptyState,
} from '@/components';
import { StudyPage } from '@/components/common/StudyPage';
import { StudyCourseCard } from '@/components/common/StudyCourseCard';

import { searchCourses } from '@/utils/study';
import type { StudyTabProps } from '@/navigation/types';
import { useAppStore } from '@/hooks/useAppStore';
import { useStudyStyles } from './styles';
export function CoursesScreen({ navigation }: StudyTabProps<'Courses'>) {
  useStudyRefreshOnFocus(navigation);
  const { courses: allCourses, refresh: refreshStudy } = useAppData();
  const refreshing = useAppStore(s => s.studyRemote.refreshing);
  const { t } = useTranslation();
  const { styles, isGlassTheme } = useStudyStyles();
  const [semester, setSemester] = useState('all');
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState(true);
  const courses = useMemo(
    () =>
      searchCourses(
        allCourses.filter(
          c =>
            (!current || c.active) &&
            (semester === 'all' || c.semester === semester),
        ),
        query,
      ),
    [query, current, allCourses, semester],
  );
  return (
    <StudyPage
      title={t('study.courses')}
      subtitle={t('study.courseCount', { count: courses.length })}
      onAdd={() => navigation.navigate(Routes.EDITOR, { kind: 'course' })}
    >
      {({ contentContainerStyle, scrollIndicatorInsets }) => (
        <FlatList
          refreshing={refreshing}
          onRefresh={refreshStudy}
          ListHeaderComponent={
            <View style={styles.filters}>
              <AppSelect
                label="Học kỳ"
                value={semester}
                onSelect={setSemester}
                options={[
                  { value: 'all', label: 'Tất cả học kỳ' },
                  ...Array.from(new Set(allCourses.map(c => c.semester))).map(
                    value => ({ value, label: value }),
                  ),
                ]}
              />
              <AppSearchBar
                value={query}
                onChangeText={setQuery}
                placeholder={t('study.searchCourses')}
              />
              <AppSegmentedControl
                value={current ? 'current' : 'all'}
                onChange={value => setCurrent(value === 'current')}
                variant={isGlassTheme ? 'glass' : 'standard'}
                options={[
                  { value: 'current', label: t('study.activeCourses') },
                  { value: 'all', label: t('study.allCourses') },
                ]}
              />
            </View>
          }
          data={courses}
          keyExtractor={item => item.id}
          contentContainerStyle={[styles.list, contentContainerStyle]}
          contentInsetAdjustmentBehavior="never"
          scrollIndicatorInsets={scrollIndicatorInsets}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={({ item }) => (
            <StudyCourseCard
              course={item}
              onPress={() =>
                navigation.navigate(Routes.COURSE_DETAIL, { id: item.id })
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title={t('study.noCourses')}
              description={t('study.noCoursesBody')}
              actionText={t('study.clearFilters')}
              onActionPress={() => {
                setQuery('');
                setCurrent(false);
                setSemester('all');
              }}
            />
          }
        />
      )}
    </StudyPage>
  );
}
