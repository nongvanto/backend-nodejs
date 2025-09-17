import { ClassSession } from '@domain/entities/education/ClassSession';

export interface IClassSessionRepository {
  create(session: Partial<ClassSession>): Promise<ClassSession>;
  findById(id: string): Promise<ClassSession | null>;
  findByClassId(classId: string): Promise<ClassSession[]>;
  findByTeacherId(teacherId: string): Promise<ClassSession[]>;
  findByTeacherAndDateRange(
    teacherId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<ClassSession[]>;
  findConflictingSessions(
    teacherId: string,
    sessionDate: Date,
    startTime: string,
    endTime: string,
    excludeSessionId?: string,
  ): Promise<ClassSession[]>;
  findAll(filters?: {
    classId?: string;
    teacherId?: string;
    status?: string;
    sessionDate?: Date;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ sessions: ClassSession[]; total: number }>;
  update(id: string, session: Partial<ClassSession>): Promise<ClassSession>;
  delete(id: string): Promise<void>;
  findUpcomingSessions(teacherId: string, days?: number): Promise<ClassSession[]>;
}