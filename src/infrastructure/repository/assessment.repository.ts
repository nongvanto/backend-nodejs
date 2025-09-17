import { Injectable } from '@nestjs/common';
import { Assessment } from '@domain/entities/education/Assessment';
import { IAssessmentRepository } from '@domain/interfaces/repositories/education/assessment-repository.interface';

@Injectable()
export class AssessmentRepository implements IAssessmentRepository {
  private assessments: Assessment[] = [];

  async create(assessment: Partial<Assessment>): Promise<Assessment> {
    const newAssessment = {
      id: Date.now().toString(),
      classId: assessment.classId || '',
      teacherId: assessment.teacherId || '',
      title: assessment.title || '',
      description: assessment.description || '',
      type: assessment.type || 'other',
      maxScore: assessment.maxScore || 100,
      weight: assessment.weight || 1,
      dueDate: assessment.dueDate,
      submissionDeadline: assessment.submissionDeadline,
      instructions: assessment.instructions || '',
      materials: assessment.materials || [],
      isPublished: assessment.isPublished || false,
      allowLateSubmission: assessment.allowLateSubmission || false,
      latePenalty: assessment.latePenalty || 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Assessment;
    
    this.assessments.push(newAssessment);
    return newAssessment;
  }

  async findById(id: string): Promise<Assessment | null> {
    return this.assessments.find(a => a.id === id) || null;
  }

  async findByClassId(classId: string): Promise<Assessment[]> {
    return this.assessments.filter(a => a.classId === classId);
  }

  async findByTeacherId(teacherId: string): Promise<Assessment[]> {
    return this.assessments.filter(a => a.teacherId === teacherId);
  }

  async findByClassAndTeacher(classId: string, teacherId: string): Promise<Assessment[]> {
    return this.assessments.filter(a => a.classId === classId && a.teacherId === teacherId);
  }

  async findAll(filters?: {
    classId?: string;
    teacherId?: string;
    type?: string;
    isPublished?: boolean;
    dueDateFrom?: Date;
    dueDateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ assessments: Assessment[]; total: number }> {
    let filtered = this.assessments;
    
    if (filters) {
      if (filters.classId) filtered = filtered.filter(a => a.classId === filters.classId);
      if (filters.teacherId) filtered = filtered.filter(a => a.teacherId === filters.teacherId);
      if (filters.type) filtered = filtered.filter(a => a.type === filters.type);
      if (filters.isPublished !== undefined) filtered = filtered.filter(a => a.isPublished === filters.isPublished);
      if (filters.dueDateFrom && filters.dueDateTo) {
        filtered = filtered.filter(a => a.dueDate && a.dueDate >= filters.dueDateFrom! && a.dueDate <= filters.dueDateTo!);
      }
    }

    return { assessments: filtered, total: filtered.length };
  }

  async update(id: string, assessment: Partial<Assessment>): Promise<Assessment> {
    const index = this.assessments.findIndex(a => a.id === id);
    if (index === -1) throw new Error('Assessment not found');
    
    this.assessments[index] = { ...this.assessments[index], ...assessment, updatedAt: new Date() };
    return this.assessments[index];
  }

  async delete(id: string): Promise<void> {
    const index = this.assessments.findIndex(a => a.id === id);
    if (index === -1) throw new Error('Assessment not found');
    this.assessments.splice(index, 1);
  }

  async findUpcomingDeadlines(teacherId: string, days = 7): Promise<Assessment[]> {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);
    
    return this.assessments
      .filter(a => a.teacherId === teacherId && a.dueDate && a.dueDate <= endDate)
      .sort((a, b) => (a.dueDate?.getTime() || 0) - (b.dueDate?.getTime() || 0));
  }
}