import { Teacher } from '@domain/entities/education/Teacher';
import { Class } from './Class';

export interface ClassNote {
  id: string;
  classId: string;
  teacherId: string;
  title: string;
  content: string;
  noteDate: Date;
  type: 'lesson_summary' | 'student_observation' | 'teaching_reflection' | 'administrative' | 'other';
  isPrivate: boolean;
  tags?: string[];
  priority: 'low' | 'medium' | 'high';

  class?: Class;
  teacher?: Teacher;

  createdAt: Date;
  updatedAt: Date;
}

export interface CreateClassNoteDto {
  classId: string;
  title: string;
  content: string;
  noteDate?: Date;
  type: 'lesson_summary' | 'student_observation' | 'teaching_reflection' | 'administrative' | 'other';
  isPrivate?: boolean;
  tags?: string[];
  priority?: 'low' | 'medium' | 'high';
}

export interface UpdateClassNoteDto {
  title?: string;
  content?: string;
  noteDate?: Date;
  type?: 'lesson_summary' | 'student_observation' | 'teaching_reflection' | 'administrative' | 'other';
  isPrivate?: boolean;
  tags?: string[];
  priority?: 'low' | 'medium' | 'high';
}