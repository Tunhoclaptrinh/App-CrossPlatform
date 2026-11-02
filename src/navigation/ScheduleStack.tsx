import { createStudyStack } from './StudyStack';
import { TimetableScreen } from '@/screens/Study/Timetable';
import { Routes } from './routes';
export default createStudyStack(Routes.SCHEDULE, TimetableScreen);
