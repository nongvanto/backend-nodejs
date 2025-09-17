import { Assessment } from '@domain/entities/education/Assessment';

export interface IAssessmentRepository {
  create(assessment: Partial<Assessment>): Promise<Assessment>;
  findById(id: string): Promise<Assessment | null>;
  findByClassId(classId: string): Promise<Assessment[]>;
  findByTeacherId(teacherId: string): Promise<Assessment[]>;
  findByClassAndTeacher(classId: string, teacherId: string): Promise<Assessment[]>;
  findAll(filters?: {
    classId?: string;
    teacherId?: string;
    type?: string;
    isPublished?: boolean;
    dueDateFrom?: Date;
    dueDateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ assessments: Assessment[]; total: number }>;
  update(id: string, assessment: Partial<Assessment>): Promise<Assessment>;
  delete(id: string): Promise<void>;
  findUpcomingDeadlines(teacherId: string, days?: number): Promise<Assessment[]>;
}