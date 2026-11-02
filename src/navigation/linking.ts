import { LinkingOptions } from '@react-navigation/native';
import { RootStackParamList } from './types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['reactnative://', 'https://reactnativebase.app'],
  config: {
    screens: {
      StudyTabs: {
        path: 'study',
        screens: {
          Overview: { path: '', screens: { HomeScreen: '' } },
          Courses: { path: 'courses', screens: { CourseListScreen: '' } },
          Timetable: { path: 'timetable', screens: { ScheduleScreen: '' } },
          Assignments: {
            path: 'assignments',
            screens: { AssignmentListScreen: '' },
          },
          Profile: { path: 'profile', screens: { ProfileScreen: '' } },
        },
      },
      CourseDetail: 'course/:id',
      SessionDetail: 'session/:id',
      AssignmentDetail: 'assignment/:id',
      GradeDetail: 'grade/:id',
      Splash: 'splash',
      Home: 'home',
      Details: 'details/:itemId',
    },
  },
};
