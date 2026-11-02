import React from 'react';
import { ProfileScreen } from '../Profile';
import type { StudyTabProps } from '@/navigation/types';
export default function EditProfileScreen(props: StudyTabProps<'Profile'>) {
  return <ProfileScreen {...props} mode="edit" />;
}
