import { createStudyStack } from './StudyStack';
import { OverviewScreen } from '@/screens/Study/Overview';
import { Routes } from './routes';
export default createStudyStack(Routes.OVERVIEW_SCREEN, OverviewScreen);
