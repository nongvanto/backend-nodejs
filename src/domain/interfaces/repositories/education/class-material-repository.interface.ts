import { ClassMaterial } from '@domain/entities/education/ClassMaterial';

export interface IClassMaterialRepository {
  create(material: Partial<ClassMaterial>): Promise<ClassMaterial>;
  findById(id: string): Promise<ClassMaterial | null>;
  findByClassId(classId: string): Promise<ClassMaterial[]>;
  findByTeacherId(teacherId: string): Promise<ClassMaterial[]>;
  findByClassAndTeacher(classId: string, teacherId: string): Promise<ClassMaterial[]>;
  findAll(filters?: {
    classId?: string;
    teacherId?: string;
    category?: string;
    isActive?: boolean;
    tags?: string[];
    page?: number;
    limit?: number;
  }): Promise<{ materials: ClassMaterial[]; total: number }>;
  update(id: string, material: Partial<ClassMaterial>): Promise<ClassMaterial>;
  delete(id: string): Promise<void>;
  findByFileName(fileName: string): Promise<ClassMaterial | null>;
}