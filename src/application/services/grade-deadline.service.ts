import { Injectable, Inject, NotFoundException, ForbiddenException } from '@nestjs/common';
import { LoggerService } from '@application/services/logger.service';
import { Assessment } from '@domain/entities/education/Assessment';
import { IAssessmentRepository } from '@domain/interfaces/repositories/education/assessment-repository.interface';
import { IGradeRepository } from '@domain/interfaces/repositories/education/grade-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';

export interface GradeDeadlineAlert {
  assessmentId: string;
  assessmentTitle: string;
  classId: string;
  className: string;
  dueDate: Date;
  submissionDeadline: Date;
  totalStudents: number;
  gradedStudents: number;
  pendingGrades: number;
  daysUntilDeadline: number;
  isOverdue: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface ManagerOversightReport {
  teacherId: string;
  teacherName: string;
  totalAssessments: number;
  overdueGrades: number;
  pendingGrades: number;
  complianceScore: number; // 0-100 based on timeliness
  alerts: GradeDeadlineAlert[];
  recentActivity: {
    assessmentId: string;
    action: string;
    timestamp: Date;
  }[];
}

@Injectable()
export class GradeDeadlineService {
  constructor(
    @Inject('IAssessmentRepository') private readonly assessmentRepository: IAssessmentRepository,
    @Inject('IGradeRepository') private readonly gradeRepository: IGradeRepository,
    @Inject('IClassRepository') private readonly classRepository: IClassRepository,
    @Inject('IEnrollmentRepository') private readonly enrollmentRepository: IEnrollmentRepository,
    private readonly logger: LoggerService,
  ) {}

  async getTeacherDeadlineAlerts(teacherId: string): Promise<GradeDeadlineAlert[]> {
    const assessments = await this.assessmentRepository.findByTeacherId(teacherId);
    const alerts: GradeDeadlineAlert[] = [];

    for (const assessment of assessments) {
      if (!assessment.submissionDeadline) continue;

      const alert = await this.calculateDeadlineAlert(assessment);
      if (alert.severity !== 'low' || alert.isOverdue) {
        alerts.push(alert);
      }
    }

    return alerts.sort((a, b) => a.daysUntilDeadline - b.daysUntilDeadline);
  }

  async getUpcomingDeadlines(teacherId: string, days: number = 7): Promise<Assessment[]> {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);

    const assessments = await this.assessmentRepository.findByTeacherId(teacherId);

    return assessments.filter(assessment =>
      assessment.submissionDeadline &&
      assessment.submissionDeadline >= new Date() &&
      assessment.submissionDeadline <= endDate
    ).sort((a, b) =>
      new Date(a.submissionDeadline!).getTime() - new Date(b.submissionDeadline!).getTime()
    );
  }

  async getManagerOversightReport(managerId: string, classIds?: string[]): Promise<ManagerOversightReport[]> {
    // In real implementation, validate manager access to these classes
    let classes;
    if (classIds) {
      classes = await Promise.all(
        classIds.map(id => this.classRepository.findById(id))
      );
      classes = classes.filter(Boolean);
    } else {
      // Get all classes for the manager's oversight
      classes = await this.classRepository.findAll({});
      classes = classes.classes; // Extract classes array from paginated result
    }

    const teacherReports = new Map<string, ManagerOversightReport>();

    for (const classEntity of classes) {
      if (!classEntity) continue;

      const teacherId = classEntity.teacherId;
      if (!teacherReports.has(teacherId)) {
        teacherReports.set(teacherId, {
          teacherId,
          teacherName: `Teacher ${teacherId}`, // In real implementation, fetch from teacher repository
          totalAssessments: 0,
          overdueGrades: 0,
          pendingGrades: 0,
          complianceScore: 100,
          alerts: [],
          recentActivity: [],
        });
      }

      const report = teacherReports.get(teacherId)!;
      const assessments = await this.assessmentRepository.findByClassAndTeacher(
        classEntity.id,
        teacherId
      );

      report.totalAssessments += assessments.length;

      for (const assessment of assessments) {
        if (!assessment.submissionDeadline) continue;

        const alert = await this.calculateDeadlineAlert(assessment);

        if (alert.isOverdue) {
          report.overdueGrades += alert.pendingGrades;
        }

        report.pendingGrades += alert.pendingGrades;

        if (alert.severity === 'high' || alert.severity === 'critical' || alert.isOverdue) {
          report.alerts.push(alert);
        }
      }

      // Calculate compliance score (simplified)
      const totalPossibleGrades = report.totalAssessments * 30; // Assume 30 students per class average
      const gradingEfficiency = totalPossibleGrades > 0
        ? Math.max(0, 100 - (report.pendingGrades / totalPossibleGrades) * 100)
        : 100;

      const overduepenalty = Math.min(50, report.overdueGrades * 2); // Up to 50 point penalty
      report.complianceScore = Math.max(0, gradingEfficiency - overduepenalty);
    }

    return Array.from(teacherReports.values())
      .sort((a, b) => a.complianceScore - b.complianceScore); // Worst compliance first
  }

  async extendDeadline(assessmentId: string, newDeadline: Date, managerId: string, reason: string): Promise<Assessment> {
    const assessment = await this.assessmentRepository.findById(assessmentId);

    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    // In real implementation, validate manager has authority over this assessment's class

    const updatedAssessment = await this.assessmentRepository.update(assessmentId, {
      submissionDeadline: newDeadline,
      updatedAt: new Date(),
    });

    // Audit log for deadline extension
    this.logger.logger(
      `Manager ${managerId} extended assessment ${assessmentId} deadline to ${newDeadline.toISOString()}. Reason: ${reason}`,
      {
        module: 'GradeDeadlineService',
        method: 'extendAssessmentDeadline',
      }
    );

    return updatedAssessment;
  }

  async escalateOverdueGrades(teacherId: string, managerId: string): Promise<{
    escalated: GradeDeadlineAlert[];
    notificationsSent: number;
  }> {
    const alerts = await this.getTeacherDeadlineAlerts(teacherId);
    const overdueAlerts = alerts.filter(alert => alert.isOverdue);

    // In real implementation, send notifications to teacher and possibly higher management
    const notificationsSent = overdueAlerts.length;

    this.logger.logger(
      `Manager ${managerId} escalated ${overdueAlerts.length} overdue grading tasks for teacher ${teacherId}`,
      {
        module: 'GradeDeadlineService',
        method: 'escalateOverdueTasks',
      }
    );

    return {
      escalated: overdueAlerts,
      notificationsSent,
    };
  }

  async getGradingMetrics(teacherId?: string, startDate?: Date, endDate?: Date): Promise<{
    averageGradingTime: number; // In hours
    onTimeRate: number; // Percentage
    totalAssessments: number;
    totalGrades: number;
    overdueCount: number;
  }> {
    let assessments;
    if (teacherId) {
      assessments = await this.assessmentRepository.findByTeacherId(teacherId);
    } else {
      const result = await this.assessmentRepository.findAll({});
      assessments = result.assessments;
    }

    // Filter by date range if provided
    if (startDate || endDate) {
      assessments = assessments.filter(assessment => {
        const createdAt = assessment.createdAt;
        if (startDate && createdAt < startDate) return false;
        if (endDate && createdAt > endDate) return false;
        return true;
      });
    }

    let totalGrades = 0;
    let onTimeGrades = 0;
    let overdueCount = 0;
    let totalGradingTimeMs = 0;

    for (const assessment of assessments) {
      if (!assessment.submissionDeadline) continue;

      const grades = await this.gradeRepository.findByAssessmentId(assessment.id);
      totalGrades += grades.length;

      for (const grade of grades) {
        const gradingTime = grade.gradedDate.getTime() - assessment.submissionDeadline.getTime();
        totalGradingTimeMs += Math.abs(gradingTime);

        if (grade.gradedDate <= assessment.submissionDeadline) {
          onTimeGrades++;
        } else {
          overdueCount++;
        }
      }
    }

    const averageGradingTime = totalGrades > 0 ? totalGradingTimeMs / totalGrades / (1000 * 60 * 60) : 0; // Convert to hours
    const onTimeRate = totalGrades > 0 ? (onTimeGrades / totalGrades) * 100 : 100;

    return {
      averageGradingTime,
      onTimeRate,
      totalAssessments: assessments.length,
      totalGrades,
      overdueCount,
    };
  }

  private async calculateDeadlineAlert(assessment: Assessment): Promise<GradeDeadlineAlert> {
    const classEntity = await this.classRepository.findById(assessment.classId);
    const enrollmentResult = await this.enrollmentRepository.findByClassId(assessment.classId);
    const grades = await this.gradeRepository.findByAssessmentId(assessment.id);

    // Handle enrollment result type
    const enrollments = Array.isArray(enrollmentResult)
      ? enrollmentResult
      : (enrollmentResult as any)?.enrollments || [];

    const totalStudents = enrollments.length;
    const gradedStudents = grades.length;
    const pendingGrades = Math.max(0, totalStudents - gradedStudents);

    const now = new Date();
    const daysUntilDeadline = Math.ceil(
      (assessment.submissionDeadline!.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    const isOverdue = daysUntilDeadline < 0;

    // Calculate severity
    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';
    if (isOverdue) {
      severity = 'critical';
    } else if (daysUntilDeadline <= 1) {
      severity = 'high';
    } else if (daysUntilDeadline <= 3) {
      severity = 'medium';
    }

    // Adjust severity based on pending grades percentage
    const pendingPercentage = totalStudents > 0 ? (pendingGrades / totalStudents) * 100 : 0;
    if (pendingPercentage > 50 && severity === 'low') {
      severity = 'medium';
    }

    return {
      assessmentId: assessment.id,
      assessmentTitle: assessment.title,
      classId: assessment.classId,
      className: classEntity?.name || 'Unknown Class',
      dueDate: assessment.dueDate || assessment.submissionDeadline!,
      submissionDeadline: assessment.submissionDeadline!,
      totalStudents,
      gradedStudents,
      pendingGrades,
      daysUntilDeadline,
      isOverdue,
      severity,
    };
  }
}