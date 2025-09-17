import { Teacher } from '@domain/entities/education/Teacher';
import { Class } from './Class';

export interface ClassMaterial {
  id: string;
  classId: string;
  teacherId: string;
  title: string;
  description?: string;
  fileName: string;
  originalName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  uploadDate: Date;
  isActive: boolean;
  tags?: string[];
  category: 'lesson_plan' | 'worksheet' | 'presentation' | 'resource' | 'other';

  class?: Class;
  teacher?: Teacher;

  createdAt: Date;
  updatedAt: Date;
}

export interface CreateClassMaterialDto {
  classId: string;
  title: string;
  description?: string;
  fileName: string;
  originalName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  tags?: string[];
  category: 'lesson_plan' | 'worksheet' | 'presentation' | 'resource' | 'other';
}

export interface UpdateClassMaterialDto {
  title?: string;
  description?: string;
  tags?: string[];
  category?: 'lesson_plan' | 'worksheet' | 'presentation' | 'resource' | 'other';
  isActive?: boolean;
}