import { Student } from '@domain/entities/education/Student';
import { Teacher } from '@domain/entities/education/Teacher';
import { Assessment } from './Assessment';
import { Grade } from './Grade';

export interface GradeHistory {
  id: string;
  gradeId: string;
  studentId: string;
  assessmentId: string;
  teacherId: string;
  action: 'created' | 'updated' | 'deleted' | 'excused' | 'unexcused';
  previousScore?: number;
  newScore?: number;
  previousFeedback?: string;
  newFeedback?: string;
  reason?: string;
  changedBy: string; // Teacher or Manager ID
  changedByRole: 'teacher' | 'manager' | 'admin';

  student?: Student;
  assessment?: Assessment;
  grade?: Grade;
  teacher?: Teacher;

  createdAt: Date;
}

export interface CreateGradeHistoryDto {
  gradeId: string;
  studentId: string;
  assessmentId: string;
  teacherId: string;
  action: 'created' | 'updated' | 'deleted' | 'excused' | 'unexcused';
  previousScore?: number;
  newScore?: number;
  previousFeedback?: string;
  newFeedback?: string;
  reason?: string;
  changedBy: string;
  changedByRole: 'teacher' | 'manager' | 'admin';
}

export interface GradeHistoryQuery {
  gradeId?: string;
  studentId?: string;
  assessmentId?: string;
  teacherId?: string;
  action?: string;
  changedBy?: string;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
}