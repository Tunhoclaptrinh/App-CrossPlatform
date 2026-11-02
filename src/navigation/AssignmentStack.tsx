import { createStudyStack } from './StudyStack';
import { AssignmentsScreen } from '@/screens/Study/Assignments';
import { Routes } from './routes';
export default createStudyStack(Routes.ASSIGNMENT_LIST, AssignmentsScreen);
