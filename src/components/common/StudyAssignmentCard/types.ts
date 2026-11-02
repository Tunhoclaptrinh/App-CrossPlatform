import type { Assignment, Course } from '@/types/study';
export interface StudyAssignmentCardProps {
  assignment: Assignment;
  now: number;
  course: Course | undefined;
  completed: boolean;
  pending?: boolean;
  saving?: boolean;
  onToggleStatus?: (completed: boolean) => void;
  onPress: () => void;
  editable?: boolean;
}
