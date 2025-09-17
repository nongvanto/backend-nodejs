import { Student } from '@domain/entities/education/Student';
import { Teacher } from '@domain/entities/education/Teacher';
import { Assessment } from './Assessment';
import { Class } from './Class';

export interface Grade {
  id: string;
  studentId: string;
  assessmentId: string;
  classId: string;
  teacherId: string;
  score: number;
  maxScore: number;
  percentage: number; // Calculated: (score / maxScore) * 100
  letterGrade?: string; // A, B, C, D, F based on percentage
  feedback?: string;
  submissionDate?: Date;
  gradedDate: Date;
  isLate: boolean;
  latePenaltyApplied?: number;
  adjustedScore?: number; // Score after late penalty
  isExcused: boolean;
  excuseReason?: string;

  student?: Student;
  assessment?: Assessment;
  class?: Class;
  teacher?: Teacher;

  createdAt: Date;
  updatedAt: Date;
}

export interface CreateGradeDto {
  studentId: string;
  assessmentId: string;
  score: number;
  feedback?: string;
  submissionDate?: Date;
  isExcused?: boolean;
  excuseReason?: string;
}

export interface UpdateGradeDto {
  score?: number;
  feedback?: string;
  submissionDate?: Date;
  isExcused?: boolean;
  excuseReason?: string;
}

export interface BulkGradeDto {
  assessmentId: string;
  grades: {
    studentId: string;
    score: number;
    feedback?: string;
    submissionDate?: Date;
    isExcused?: boolean;
    excuseReason?: string;
  }[];
}