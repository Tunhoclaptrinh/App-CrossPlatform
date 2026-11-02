import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  StudyAssignmentCard,
  type StudyAssignmentCardProps,
} from '@/components/common/StudyAssignmentCard';
import { useToast } from '@/components/common/AppToast';
import { useAppStore } from '@/hooks/useAppStore';
import { isCompleted } from '@/utils/study';

type Props = Omit<
  StudyAssignmentCardProps,
  'course' | 'completed' | 'pending' | 'saving' | 'onToggleStatus'
>;
/** Screen-layer controller: connects durable business state to the base presentation card. */
function AssignmentCard(props: Props) {
  const { assignment } = props;
  const course = useAppStore(s =>
    s.studyData.courses.find(c => c.id === assignment.courseId),
  );
  const completed = useAppStore(s =>
    isCompleted(assignment, s.assignmentCompletion),
  );
  const pending = useAppStore(s =>
    s.studyRemote.outbox.some(
      a => a.resource === 'assignments' && a.entityId === assignment.id,
    ),
  );
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const { t } = useTranslation();
  const toggle = async (value: boolean) => {
    setSaving(true);
    try {
      await useAppStore.getState().setAssignmentCompleted(assignment.id, value);
      toast.success(t('study.updateSuccess'));
    } catch {
      toast.error(t('study.saveError'));
    } finally {
      setSaving(false);
    }
  };
  return (
    <StudyAssignmentCard
      {...props}
      course={course}
      completed={completed}
      pending={pending}
      saving={saving}
      onToggleStatus={toggle}
    />
  );
}
export default React.memo(AssignmentCard);
