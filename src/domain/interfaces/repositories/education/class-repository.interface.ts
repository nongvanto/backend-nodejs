import { Class } from '@domain/entities/education/Class';

export interface IClassRepository {
  create(classEntity: Partial<Class>): Promise<Class>;
  findById(id: string): Promise<Class | null>;
  findByClassCode(classCode: string): Promise<Class | null>;
  findAll(filters?: {
    courseId?: string;
    teacherId?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ classes: Class[]; total: number }>;
  update(id: string, classEntity: Partial<Class>): Promise<Class>;
  delete(id: string): Promise<void>;
  findByTeacherId(teacherId: string): Promise<Class[]>;
  findActiveclasses(): Promise<Class[]>;
}