export class Homework {
  readonly id: string;
  classId: string;
  teacherId: string;
  title: string;
  description: string;
  assignedDate: Date;
  dueDate: Date;
  type: 'exercise' | 'essay' | 'presentation' | 'test' | 'project';
  attachments?: string[];
  instructions?: string;
  maxGrade: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export class HomeworkSubmission {
  readonly id: string;
  homeworkId: string;
  studentId: string;
  submissionDate?: Date;
  content?: string;
  attachments?: string[];
  grade?: number;
  feedback?: string;
  status: 'not_submitted' | 'submitted' | 'graded' | 'late';
  gradedBy?: string; // teacherId
  gradedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}