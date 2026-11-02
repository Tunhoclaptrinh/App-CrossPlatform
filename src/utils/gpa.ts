import type { Course, CourseGrade } from '@/types/study';
import { gradeGpaAverage, gradeTotal, getGradeClassification } from './study';
export const toScale4 = (score10: number) =>
  getGradeClassification(score10).gpa;
export const calcGpa = (grades: CourseGrade[], courses: Course[]) =>
  gradeGpaAverage(grades, courses);
export const accumulatedCredits = (grades: CourseGrade[], courses: Course[]) =>
  grades.reduce((sum, g) => {
    const total = gradeTotal(g);
    return (
      sum +
      (total !== null && total >= 4
        ? courses.find(c => c.id === g.courseId)?.credits ?? 0
        : 0)
    );
  }, 0);
