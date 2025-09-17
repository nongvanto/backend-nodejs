import { Homework, HomeworkSubmission } from '@domain/entities/education/Homework';

export interface IHomeworkRepository {
  create(homework: Partial<Homework>): Promise<Homework>;
  findById(id: string): Promise<Homework | null>;
  findByClassId(classId: string): Promise<Homework[]>;
  findByTeacherId(teacherId: string): Promise<Homework[]>;
  findAll(filters?: {
    classId?: string;
    teacherId?: string;
    type?: string;
    isActive?: boolean;
    dueDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ homeworks: Homework[]; total: number }>;
  update(id: string, homework: Partial<Homework>): Promise<Homework>;
  delete(id: string): Promise<void>;
  findActiveHomeworks(): Promise<Homework[]>;
}

export interface IHomeworkSubmissionRepository {
  create(submission: Partial<HomeworkSubmission>): Promise<HomeworkSubmission>;
  findById(id: string): Promise<HomeworkSubmission | null>;
  findByHomeworkId(homeworkId: string): Promise<HomeworkSubmission[]>;
  findByStudentId(studentId: string): Promise<HomeworkSubmission[]>;
  findByStudentAndHomework(studentId: string, homeworkId: string): Promise<HomeworkSubmission | null>;
  findAll(filters?: {
    homeworkId?: string;
    studentId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ submissions: HomeworkSubmission[]; total: number }>;
  update(id: string, submission: Partial<HomeworkSubmission>): Promise<HomeworkSubmission>;
  delete(id: string): Promise<void>;
  findPendingGrading(teacherId?: string): Promise<HomeworkSubmission[]>;
}