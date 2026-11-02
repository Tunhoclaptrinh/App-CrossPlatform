import React from 'react';
import {
  StudySessionCard,
  type StudySessionCardProps,
} from '@/components/common/StudySessionCard';
import { useAppStore } from '@/hooks/useAppStore';
/** Screen-layer adapter supplies the selected course; the base card only renders props. */
function SessionCard(props: Omit<StudySessionCardProps, 'courseName'>) {
  const name = useAppStore(
    s =>
      s.studyData.courses.find(c => c.id === props.session.courseId)?.name ??
      '',
  );
  return <StudySessionCard {...props} courseName={name} />;
}
export default React.memo(SessionCard);
