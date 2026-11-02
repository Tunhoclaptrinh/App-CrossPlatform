export interface ServerStudent {
  id: string | number;
  studentCode: string;
  fullName: string;
  className: string;
  major: string;
  email: string;
  phone: string;
  updatedAt: string;
}
export interface ServerCourse {
  id: string | number;
  code: string;
  name: string;
  credits: number;
  lecturer: string;
  description: string;
  semester: string;
  active?: boolean;
}
export interface ServerSession {
  id: string | number;
  courseId: string | number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  note: string;
  kind?: 'lecture' | 'practice';
}
export interface ServerAssignment {
  id: string | number;
  courseId: string | number;
  title: string;
  description: string;
  dueDate: string;
  status: 'todo' | 'done';
  updatedAt: string;
}
export interface ServerGrade {
  id: string | number;
  courseId: string | number;
  semester: string;
  attendance: number | null;
  midterm: number | null;
  final: number | null;
  total: number | null;
  letter: string;
  components?: { name: string; weight: number; score: number | null }[];
}
export type Resource =
  | 'students'
  | 'courses'
  | 'sessions'
  | 'assignments'
  | 'grades';
export interface OutboxAction {
  id: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  url: string;
  body?: Record<string, unknown>;
  createdAt: string;
  entityId: string;
  resource: Resource;
}
export interface QueryCache {
  data: unknown;
  savedAt: string;
}
export interface RemoteState {
  legacyBackup?: import('@/types/study').StudyBackup;
  enabled: boolean;
  online: boolean;
  loading: boolean;
  refreshing: boolean;
  syncing: boolean;
  error: string | null;
  notice: string | null;
  cache: Record<string, QueryCache>;
  outbox: OutboxAction[];
}
