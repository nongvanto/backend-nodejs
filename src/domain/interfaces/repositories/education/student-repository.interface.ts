import { Student } from '@domain/entities/education/Student';

export interface IStudentRepository {
  create(student: Partial<Student>): Promise<Student>;
  findById(id: string): Promise<Student | null>;
  findByStudentCode(studentCode: string): Promise<Student | null>;
  findByEmail(email: string): Promise<Student | null>;
  findAll(filters?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ students: Student[]; total: number }>;
  update(id: string, student: Partial<Student>): Promise<Student>;
  delete(id: string): Promise<void>;
  findByClassId(classId: string): Promise<Student[]>;
}