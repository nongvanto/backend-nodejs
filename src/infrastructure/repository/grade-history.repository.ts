import { Injectable } from '@nestjs/common';
import { GradeHistory, GradeHistoryQuery } from '@domain/entities/education/GradeHistory';
import { IGradeHistoryRepository } from '@domain/interfaces/repositories/education/grade-history-repository.interface';

@Injectable()
export class GradeHistoryRepository implements IGradeHistoryRepository {
  private history: GradeHistory[] = [];

  async create(historyData: Partial<GradeHistory>): Promise<GradeHistory> {
    const newHistory = {
      id: Date.now().toString(),
      gradeId: historyData.gradeId || '',
      studentId: historyData.studentId || '',
      assessmentId: historyData.assessmentId || '',
      teacherId: historyData.teacherId || '',
      action: historyData.action || 'created',
      previousScore: historyData.previousScore,
      newScore: historyData.newScore,
      previousFeedback: historyData.previousFeedback,
      newFeedback: historyData.newFeedback,
      reason: historyData.reason,
      changedBy: historyData.changedBy || '',
      changedByRole: historyData.changedByRole || 'teacher',
      createdAt: new Date(),
    } as GradeHistory;
    
    this.history.push(newHistory);
    return newHistory;
  }

  async findById(id: string): Promise<GradeHistory | null> {
    return this.history.find(h => h.id === id) || null;
  }

  async findByGradeId(gradeId: string): Promise<GradeHistory[]> {
    return this.history.filter(h => h.gradeId === gradeId);
  }

  async findByStudentId(studentId: string): Promise<GradeHistory[]> {
    return this.history.filter(h => h.studentId === studentId);
  }

  async findByTeacherId(teacherId: string): Promise<GradeHistory[]> {
    return this.history.filter(h => h.teacherId === teacherId);
  }

  async findAll(filters: GradeHistoryQuery): Promise<{ history: GradeHistory[]; total: number }> {
    let filtered = this.history;
    
    if (filters.gradeId) filtered = filtered.filter(h => h.gradeId === filters.gradeId);
    if (filters.studentId) filtered = filtered.filter(h => h.studentId === filters.studentId);
    if (filters.assessmentId) filtered = filtered.filter(h => h.assessmentId === filters.assessmentId);
    if (filters.teacherId) filtered = filtered.filter(h => h.teacherId === filters.teacherId);
    if (filters.action) filtered = filtered.filter(h => h.action === filters.action);

    return { history: filtered, total: filtered.length };
  }

  async findRecentChanges(teacherId: string, limit = 20): Promise<GradeHistory[]> {
    return this.history
      .filter(h => h.teacherId === teacherId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async findAuditTrail(studentId: string, assessmentId: string): Promise<GradeHistory[]> {
    return this.history
      .filter(h => h.studentId === studentId && h.assessmentId === assessmentId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }
}