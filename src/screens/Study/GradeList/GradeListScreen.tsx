import React from 'react';
import { ProfileScreen } from '../Profile';
import type { StudyTabProps } from '@/navigation/types';
export default function GradeListScreen(props: StudyTabProps<'Profile'>) {
  return <ProfileScreen {...props} mode="grades" />;
}
