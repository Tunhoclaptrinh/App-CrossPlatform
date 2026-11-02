import type { StudyData, StudentProfile } from '@/types/study';
import type {
  ServerAssignment,
  ServerCourse,
  ServerGrade,
  ServerSession,
  ServerStudent,
} from '@/api/types';
export interface Snapshot {
  student: ServerStudent;
  courses: ServerCourse[];
  sessions: ServerSession[];
  assignments: ServerAssignment[];
  grades: ServerGrade[];
}
export function decodeSnapshot(
  snapshot: Snapshot,
  term: StudyData['term'],
): { studyData: StudyData; studentProfile: StudentProfile } {
  const p = snapshot.student;
  return {
    studentProfile: {
      studentId: p.studentCode,
      fullName: p.fullName,
      className: p.className,
      major: p.major,
      email: p.email,
      phone: p.phone,
    },
    studyData: {
      term,
      isSample: false,
      courses: snapshot.courses.map(c => ({
        ...c,
        id: String(c.id),
        active: c.active ?? true,
      })),
      sessions: snapshot.sessions.map(s => ({
        id: String(s.id),
        courseId: String(s.courseId),
        weekday: s.dayOfWeek - 2,
        startTime: s.startTime,
        endTime: s.endTime,
        room: s.room,
        kind: s.kind ?? 'lecture',
        note: s.note ?? '',
      })),
      assignments: snapshot.assignments.map(a => ({
        id: String(a.id),
        courseId: String(a.courseId),
        title: a.title,
        description: a.description,
        dueAt: a.dueDate,
        completed: a.status === 'done',
      })),
      grades: snapshot.grades.map(g => ({
        id: String(g.id),
        courseId: String(g.courseId),
        components: g.components ?? [
          { name: 'attendance', weight: 0.1, score: g.attendance },
          { name: 'midterm', weight: 0.3, score: g.midterm },
          { name: 'final', weight: 0.6, score: g.final },
        ],
      })),
    },
  };
}
