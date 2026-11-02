import { createStudyStack } from './StudyStack';
import { ProfileScreen } from '@/screens/Study/Profile';
import { Routes } from './routes';
export default createStudyStack(Routes.PROFILE_SCREEN, ProfileScreen);
