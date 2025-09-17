import { Grade } from '@domain/entities/education/Grade';

export interface IGradeRepository {
  create(grade: Partial<Grade>): Promise<Grade>;
  findById(id: string): Promise<Grade | null>;
  findByStudentId(studentId: string): Promise<Grade[]>;
  findByAssessmentId(assessmentId: string): Promise<Grade[]>;
  findByClassId(classId: string): Promise<Grade[]>;
  findByTeacherId(teacherId: string): Promise<Grade[]>;
  findByStudentAndAssessment(studentId: string, assessmentId: string): Promise<Grade | null>;
  findByStudentAndClass(studentId: string, classId: string): Promise<Grade[]>;
  findAll(filters?: {
    studentId?: string;
    assessmentId?: string;
    classId?: string;
    teacherId?: string;
    minScore?: number;
    maxScore?: number;
    isLate?: boolean;
    isExcused?: boolean;
    gradedDateFrom?: Date;
    gradedDateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ grades: Grade[]; total: number }>;
  update(id: string, grade: Partial<Grade>): Promise<Grade>;
  delete(id: string): Promise<void>;
  findClassAverages(classId: string): Promise<{ assessmentId: string; average: number; count: number }[]>;
  findStudentGPA(studentId: string, classId?: string): Promise<number>;
}