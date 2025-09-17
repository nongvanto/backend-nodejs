import { GradeHistory, GradeHistoryQuery } from '@domain/entities/education/GradeHistory';

export interface IGradeHistoryRepository {
  create(history: Partial<GradeHistory>): Promise<GradeHistory>;
  findById(id: string): Promise<GradeHistory | null>;
  findByGradeId(gradeId: string): Promise<GradeHistory[]>;
  findByStudentId(studentId: string): Promise<GradeHistory[]>;
  findByTeacherId(teacherId: string): Promise<GradeHistory[]>;
  findAll(filters: GradeHistoryQuery): Promise<{ history: GradeHistory[]; total: number }>;
  findRecentChanges(teacherId: string, limit?: number): Promise<GradeHistory[]>;
  findAuditTrail(studentId: string, assessmentId: string): Promise<GradeHistory[]>;
}