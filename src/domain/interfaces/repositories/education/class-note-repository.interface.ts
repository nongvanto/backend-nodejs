import { ClassNote } from '@domain/entities/education/ClassNote';

export interface IClassNoteRepository {
  create(note: Partial<ClassNote>): Promise<ClassNote>;
  findById(id: string): Promise<ClassNote | null>;
  findByClassId(classId: string): Promise<ClassNote[]>;
  findByTeacherId(teacherId: string): Promise<ClassNote[]>;
  findByClassAndTeacher(classId: string, teacherId: string): Promise<ClassNote[]>;
  findAll(filters?: {
    classId?: string;
    teacherId?: string;
    type?: string;
    isPrivate?: boolean;
    priority?: string;
    tags?: string[];
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ notes: ClassNote[]; total: number }>;
  update(id: string, note: Partial<ClassNote>): Promise<ClassNote>;
  delete(id: string): Promise<void>;
  findRecentNotes(teacherId: string, limit?: number): Promise<ClassNote[]>;
}