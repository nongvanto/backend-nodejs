import { Teacher } from '@domain/entities/education/Teacher';

export interface ITeacherRepository {
  create(teacher: Partial<Teacher>): Promise<Teacher>;
  findById(id: string): Promise<Teacher | null>;
  findByAuthId(authId: string): Promise<Teacher | null>;
  findByTeacherCode(teacherCode: string): Promise<Teacher | null>;
  findAll(filters?: {
    isActive?: boolean;
    specialization?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ teachers: Teacher[]; total: number }>;
  update(id: string, teacher: Partial<Teacher>): Promise<Teacher>;
  delete(id: string): Promise<void>;
  findAvailableTeachers(): Promise<Teacher[]>;
}