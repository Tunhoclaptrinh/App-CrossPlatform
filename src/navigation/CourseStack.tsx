import { createStudyStack } from './StudyStack';
import { CoursesScreen } from '@/screens/Study/Courses';
import { Routes } from './routes';
export default createStudyStack(Routes.COURSE_LIST, CoursesScreen);
