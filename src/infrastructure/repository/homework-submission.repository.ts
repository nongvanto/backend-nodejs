import { Injectable } from '@nestjs/common';
import { HomeworkSubmission } from '@domain/entities/education/Homework';
import { IHomeworkSubmissionRepository } from '@domain/interfaces/repositories/education/homework-repository.interface';

@Injectable()
export class HomeworkSubmissionRepository implements IHomeworkSubmissionRepository {
  private submissions: HomeworkSubmission[] = [];

  async create(submission: Partial<HomeworkSubmission>): Promise<HomeworkSubmission> {
    const newSubmission = new HomeworkSubmission();
    Object.assign(newSubmission, {
      id: Date.now().toString(),
      homeworkId: submission.homeworkId || '',
      studentId: submission.studentId || '',
      submissionDate: submission.submissionDate,
      content: submission.content || '',
      attachments: submission.attachments || [],
      grade: submission.grade,
      feedback: submission.feedback || '',
      status: submission.status || 'not_submitted',
      gradedBy: submission.gradedBy,
      gradedAt: submission.gradedAt,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    
    this.submissions.push(newSubmission);
    return newSubmission;
  }

  async findById(id: string): Promise<HomeworkSubmission | null> {
    return this.submissions.find(s => s.id === id) || null;
  }

  async findByHomeworkId(homeworkId: string): Promise<HomeworkSubmission[]> {
    return this.submissions.filter(s => s.homeworkId === homeworkId);
  }

  async findByStudentId(studentId: string): Promise<HomeworkSubmission[]> {
    return this.submissions.filter(s => s.studentId === studentId);
  }

  async findByStudentAndHomework(studentId: string, homeworkId: string): Promise<HomeworkSubmission | null> {
    return this.submissions.find(s => s.studentId === studentId && s.homeworkId === homeworkId) || null;
  }

  async findAll(filters?: {
    homeworkId?: string;
    studentId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ submissions: HomeworkSubmission[]; total: number }> {
    let filtered = this.submissions;
    
    if (filters) {
      if (filters.homeworkId) filtered = filtered.filter(s => s.homeworkId === filters.homeworkId);
      if (filters.studentId) filtered = filtered.filter(s => s.studentId === filters.studentId);
      if (filters.status) filtered = filtered.filter(s => s.status === filters.status);
    }

    return { submissions: filtered, total: filtered.length };
  }

  async update(id: string, submission: Partial<HomeworkSubmission>): Promise<HomeworkSubmission> {
    const index = this.submissions.findIndex(s => s.id === id);
    if (index === -1) throw new Error('Submission not found');
    
    Object.assign(this.submissions[index], submission, { updatedAt: new Date() });
    return this.submissions[index];
  }

  async delete(id: string): Promise<void> {
    const index = this.submissions.findIndex(s => s.id === id);
    if (index === -1) throw new Error('Submission not found');
    this.submissions.splice(index, 1);
  }

  async findPendingGrading(teacherId?: string): Promise<HomeworkSubmission[]> {
    return this.submissions.filter(s => 
      s.status === 'submitted' && 
      (!teacherId || s.gradedBy === undefined)
    );
  }
}