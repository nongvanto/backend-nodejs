import { Teacher } from '@domain/entities/education/Teacher';
import { Class } from './Class';

export interface Assessment {
  id: string;
  classId: string;
  teacherId: string;
  title: string;
  description?: string;
  type: 'homework' | 'quiz' | 'midterm' | 'final' | 'project' | 'presentation' | 'participation' | 'other';
  maxScore: number;
  weight: number; // Percentage weight in final grade (0-100)
  dueDate?: Date;
  submissionDeadline?: Date;
  instructions?: string;
  materials?: string[]; // File paths for assessment materials
  isPublished: boolean;
  allowLateSubmission: boolean;
  latePenalty?: number; // Percentage penalty per day late

  class?: Class;
  teacher?: Teacher;

  createdAt: Date;
  updatedAt: Date;
}

export interface CreateAssessmentDto {
  classId: string;
  title: string;
  description?: string;
  type: 'homework' | 'quiz' | 'midterm' | 'final' | 'project' | 'presentation' | 'participation' | 'other';
  maxScore: number;
  weight: number;
  dueDate?: Date;
  submissionDeadline?: Date;
  instructions?: string;
  allowLateSubmission?: boolean;
  latePenalty?: number;
}

export interface UpdateAssessmentDto {
  title?: string;
  description?: string;
  maxScore?: number;
  weight?: number;
  dueDate?: Date;
  submissionDeadline?: Date;
  instructions?: string;
  isPublished?: boolean;
  allowLateSubmission?: boolean;
  latePenalty?: number;
}