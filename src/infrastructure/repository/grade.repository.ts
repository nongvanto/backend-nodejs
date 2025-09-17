import { Injectable } from '@nestjs/common';
import { Grade } from '@domain/entities/education/Grade';
import { IGradeRepository } from '@domain/interfaces/repositories/education/grade-repository.interface';

@Injectable()
export class GradeRepository implements IGradeRepository {
  private grades: Grade[] = [];

  async create(grade: Partial<Grade>): Promise<Grade> {
    const newGrade = {
      id: Date.now().toString(),
      studentId: grade.studentId || '',
      assessmentId: grade.assessmentId || '',
      classId: grade.classId || '',
      teacherId: grade.teacherId || '',
      score: grade.score || 0,
      maxScore: grade.maxScore || 100,
      percentage: grade.percentage || (grade.score || 0) / (grade.maxScore || 100) * 100,
      letterGrade: grade.letterGrade || this.calculateLetterGrade(grade.percentage || 0),
      feedback: grade.feedback || '',
      submissionDate: grade.submissionDate,
      gradedDate: grade.gradedDate || new Date(),
      isLate: grade.isLate || false,
      latePenaltyApplied: grade.latePenaltyApplied || 0,
      adjustedScore: grade.adjustedScore || grade.score,
      isExcused: grade.isExcused || false,
      excuseReason: grade.excuseReason || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Grade;
    
    this.grades.push(newGrade);
    return newGrade;
  }

  private calculateLetterGrade(percentage: number): string {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
  }

  async findById(id: string): Promise<Grade | null> {
    return this.grades.find(g => g.id === id) || null;
  }

  async findByStudentId(studentId: string): Promise<Grade[]> {
    return this.grades.filter(g => g.studentId === studentId);
  }

  async findByAssessmentId(assessmentId: string): Promise<Grade[]> {
    return this.grades.filter(g => g.assessmentId === assessmentId);
  }

  async findByClassId(classId: string): Promise<Grade[]> {
    return this.grades.filter(g => g.classId === classId);
  }

  async findByTeacherId(teacherId: string): Promise<Grade[]> {
    return this.grades.filter(g => g.teacherId === teacherId);
  }

  async findByStudentAndAssessment(studentId: string, assessmentId: string): Promise<Grade | null> {
    return this.grades.find(g => g.studentId === studentId && g.assessmentId === assessmentId) || null;
  }

  async findByStudentAndClass(studentId: string, classId: string): Promise<Grade[]> {
    return this.grades.filter(g => g.studentId === studentId && g.classId === classId);
  }

  async findAll(filters?: {
    studentId?: string;
    assessmentId?: string;
    classId?: string;
    teacherId?: string;
    minScore?: number;
    maxScore?: number;
    isLate?: boolean;
    isExcused?: boolean;
    gradedDateFrom?: Date;
    gradedDateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ grades: Grade[]; total: number }> {
    let filtered = this.grades;
    
    if (filters) {
      if (filters.studentId) filtered = filtered.filter(g => g.studentId === filters.studentId);
      if (filters.assessmentId) filtered = filtered.filter(g => g.assessmentId === filters.assessmentId);
      if (filters.classId) filtered = filtered.filter(g => g.classId === filters.classId);
      if (filters.teacherId) filtered = filtered.filter(g => g.teacherId === filters.teacherId);
      if (filters.minScore !== undefined) filtered = filtered.filter(g => g.score >= filters.minScore!);
      if (filters.maxScore !== undefined) filtered = filtered.filter(g => g.score <= filters.maxScore!);
      if (filters.isLate !== undefined) filtered = filtered.filter(g => g.isLate === filters.isLate);
      if (filters.isExcused !== undefined) filtered = filtered.filter(g => g.isExcused === filters.isExcused);
      if (filters.gradedDateFrom) filtered = filtered.filter(g => g.gradedDate >= filters.gradedDateFrom!);
      if (filters.gradedDateTo) filtered = filtered.filter(g => g.gradedDate <= filters.gradedDateTo!);
    }

    return { grades: filtered, total: filtered.length };
  }

  async update(id: string, grade: Partial<Grade>): Promise<Grade> {
    const index = this.grades.findIndex(g => g.id === id);
    if (index === -1) throw new Error('Grade not found');
    
    this.grades[index] = { ...this.grades[index], ...grade, updatedAt: new Date() };
    return this.grades[index];
  }

  async delete(id: string): Promise<void> {
    const index = this.grades.findIndex(g => g.id === id);
    if (index === -1) throw new Error('Grade not found');
    this.grades.splice(index, 1);
  }

  async findClassAverages(classId: string): Promise<{ assessmentId: string; average: number; count: number }[]> {
    const classGrades = this.grades.filter(g => g.classId === classId);
    const assessmentGroups = new Map<string, Grade[]>();

    classGrades.forEach(grade => {
      if (!assessmentGroups.has(grade.assessmentId)) {
        assessmentGroups.set(grade.assessmentId, []);
      }
      assessmentGroups.get(grade.assessmentId)!.push(grade);
    });

    return Array.from(assessmentGroups.entries()).map(([assessmentId, grades]) => ({
      assessmentId,
      average: grades.reduce((sum, g) => sum + g.percentage, 0) / grades.length,
      count: grades.length,
    }));
  }

  async findStudentGPA(studentId: string, classId?: string): Promise<number> {
    let studentGrades = this.grades.filter(g => g.studentId === studentId);
    
    if (classId) {
      studentGrades = studentGrades.filter(g => g.classId === classId);
    }

    if (studentGrades.length === 0) return 0;

    const totalPercentage = studentGrades.reduce((sum, g) => sum + g.percentage, 0);
    return totalPercentage / studentGrades.length;
  }
}