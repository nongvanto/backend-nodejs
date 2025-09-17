import { Injectable, Inject, NotFoundException, ForbiddenException } from '@nestjs/common';
import { AttendanceService, AttendanceAlert } from './attendance.service';
import { HomeworkService, StudentHomeworkProgress } from './homework.service';
import { GradeAnalyticsService, StudentPerformance } from './grade-analytics.service';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';

export interface StudentProgressNote {
  id: string;
  studentId: string;
  classId: string;
  teacherId: string;
  noteType: 'academic' | 'behavioral' | 'attendance' | 'homework' | 'general';
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  isPositive: boolean;
  actionRequired: boolean;
  actionTaken?: string;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProgressNoteDto {
  studentId: string;
  classId: string;
  noteType: 'academic' | 'behavioral' | 'attendance' | 'homework' | 'general';
  title: string;
  content: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  isPositive?: boolean;
  actionRequired?: boolean;
  tags?: string[];
}

export interface UpdateProgressNoteDto {
  title?: string;
  content?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  isPositive?: boolean;
  actionRequired?: boolean;
  actionTaken?: string;
  tags?: string[];
}

export interface ComprehensiveStudentProgress {
  studentId: string;
  studentName: string;
  classId: string;
  className: string;

  // Academic Performance
  academicPerformance: StudentPerformance;

  // Homework Performance
  homeworkProgress: StudentHomeworkProgress;

  // Attendance Summary
  attendanceSummary: {
    totalSessions: number;
    attendedSessions: number;
    attendanceRate: number;
    consecutiveAbsences: number;
    lateCount: number;
    isAtRisk: boolean;
  };

  // Overall Assessment
  overallRisk: 'low' | 'medium' | 'high' | 'critical';
  riskFactors: string[];
  strengths: string[];
  recommendations: string[];

  // Progress Notes
  recentNotes: StudentProgressNote[];
  actionItems: StudentProgressNote[];

  // Trends
  progressTrend: 'improving' | 'stable' | 'declining';
  lastUpdated: Date;
}

export interface ClassProgressSummary {
  classId: string;
  className: string;
  totalStudents: number;

  // Risk Distribution
  lowRisk: number;
  mediumRisk: number;
  highRisk: number;
  criticalRisk: number;

  // Top Concerns
  attendanceAlerts: AttendanceAlert[];
  academicAlerts: StudentPerformance[];
  homeworkAlerts: StudentHomeworkProgress[];
  behavioralAlerts: StudentProgressNote[];

  // Class Averages
  averageAttendanceRate: number;
  averageGPA: number;
  averageHomeworkRate: number;

  // Recent Activity
  recentNotes: StudentProgressNote[];
  actionItemsCount: number;
}

@Injectable()
export class StudentProgressService {
  private progressNotes: Map<string, StudentProgressNote> = new Map();

  constructor(
    private readonly attendanceService: AttendanceService,
    private readonly homeworkService: HomeworkService,
    private readonly gradeAnalyticsService: GradeAnalyticsService,
    @Inject('IClassRepository') private readonly classRepository: IClassRepository,
    @Inject('IEnrollmentRepository') private readonly enrollmentRepository: IEnrollmentRepository,
  ) {}

  async createProgressNote(teacherId: string, noteData: CreateProgressNoteDto): Promise<StudentProgressNote> {
    await this.validateTeacherAccess(noteData.classId, teacherId);

    const note: StudentProgressNote = {
      id: `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...noteData,
      teacherId,
      priority: noteData.priority || 'medium',
      isPositive: noteData.isPositive ?? false,
      actionRequired: noteData.actionRequired ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.progressNotes.set(note.id, note);
    return note;
  }

  async updateProgressNote(
    noteId: string,
    teacherId: string,
    updateData: UpdateProgressNoteDto
  ): Promise<StudentProgressNote> {
    const note = this.progressNotes.get(noteId);

    if (!note) {
      throw new NotFoundException('Progress note not found');
    }

    if (note.teacherId !== teacherId) {
      throw new ForbiddenException('You can only update your own progress notes');
    }

    const updatedNote = {
      ...note,
      ...updateData,
      updatedAt: new Date(),
    };

    this.progressNotes.set(noteId, updatedNote);
    return updatedNote;
  }

  async deleteProgressNote(noteId: string, teacherId: string): Promise<void> {
    const note = this.progressNotes.get(noteId);

    if (!note) {
      throw new NotFoundException('Progress note not found');
    }

    if (note.teacherId !== teacherId) {
      throw new ForbiddenException('You can only delete your own progress notes');
    }

    this.progressNotes.delete(noteId);
  }

  async getStudentProgressNotes(
    studentId: string,
    classId: string,
    teacherId: string
  ): Promise<StudentProgressNote[]> {
    await this.validateTeacherAccess(classId, teacherId);

    return Array.from(this.progressNotes.values())
      .filter(note => note.studentId === studentId && note.classId === classId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getComprehensiveStudentProgress(
    studentId: string,
    classId: string,
    teacherId: string
  ): Promise<ComprehensiveStudentProgress> {
    await this.validateTeacherAccess(classId, teacherId);

    // Get academic performance
    const academicPerformance = await this.gradeAnalyticsService.getStudentPerformanceDetail(
      studentId,
      classId,
      teacherId
    );

    // Get homework progress
    const homeworkProgress = await this.homeworkService.getStudentHomeworkProgress(
      studentId,
      classId,
      teacherId
    );

    // Get attendance summary
    const attendanceHistory = await this.attendanceService.getStudentAttendanceHistory(
      studentId,
      classId,
      teacherId
    );

    const totalSessions = attendanceHistory.length;
    const attendedSessions = attendanceHistory.filter(
      r => r.status === 'present' || r.status === 'late'
    ).length;
    const attendanceRate = totalSessions > 0 ? (attendedSessions / totalSessions) * 100 : 100;
    const lateCount = attendanceHistory.filter(r => r.status === 'late').length;

    // Calculate consecutive absences
    let consecutiveAbsences = 0;
    for (const record of attendanceHistory) {
      if (record.status === 'absent') {
        consecutiveAbsences++;
      } else {
        break;
      }
    }

    const attendanceSummary = {
      totalSessions,
      attendedSessions,
      attendanceRate,
      consecutiveAbsences,
      lateCount,
      isAtRisk: attendanceRate < 80 || consecutiveAbsences >= 3,
    };

    // Calculate overall risk
    const riskFactors: string[] = [];
    let riskScore = 0;

    if (academicPerformance.currentGPA < 2.0) {
      riskFactors.push('Low academic performance');
      riskScore += 3;
    } else if (academicPerformance.currentGPA < 3.0) {
      riskFactors.push('Below average academic performance');
      riskScore += 1;
    }

    if (attendanceSummary.attendanceRate < 70) {
      riskFactors.push('Poor attendance');
      riskScore += 3;
    } else if (attendanceSummary.attendanceRate < 85) {
      riskFactors.push('Below average attendance');
      riskScore += 1;
    }

    if (homeworkProgress.submissionRate < 60) {
      riskFactors.push('Poor homework completion');
      riskScore += 2;
    } else if (homeworkProgress.submissionRate < 80) {
      riskFactors.push('Inconsistent homework submission');
      riskScore += 1;
    }

    if (consecutiveAbsences >= 5) {
      riskFactors.push('Extended absence period');
      riskScore += 3;
    } else if (consecutiveAbsences >= 3) {
      riskFactors.push('Recent consecutive absences');
      riskScore += 1;
    }

    let overallRisk: 'low' | 'medium' | 'high' | 'critical';
    if (riskScore >= 6) overallRisk = 'critical';
    else if (riskScore >= 4) overallRisk = 'high';
    else if (riskScore >= 2) overallRisk = 'medium';
    else overallRisk = 'low';

    // Identify strengths
    const strengths: string[] = [];
    if (academicPerformance.currentGPA >= 3.5) strengths.push('Strong academic performance');
    if (attendanceRate >= 95) strengths.push('Excellent attendance');
    if (homeworkProgress.submissionRate >= 90) strengths.push('Consistent homework completion');
    if (homeworkProgress.currentStreak >= 5) strengths.push('Good submission streak');
    if (academicPerformance.recentTrend === 'improving') strengths.push('Improving academic trend');

    // Generate recommendations
    const recommendations: string[] = [];
    if (riskFactors.includes('Low academic performance')) {
      recommendations.push('Consider additional tutoring or academic support');
    }
    if (riskFactors.includes('Poor attendance')) {
      recommendations.push('Schedule meeting with student and parents to address attendance issues');
    }
    if (riskFactors.includes('Poor homework completion')) {
      recommendations.push('Implement homework tracking system and regular check-ins');
    }
    if (consecutiveAbsences >= 3) {
      recommendations.push('Contact parents immediately to address absence pattern');
    }

    // Get progress notes
    const allNotes = await this.getStudentProgressNotes(studentId, classId, teacherId);
    const recentNotes = allNotes.slice(0, 5);
    const actionItems = allNotes.filter(note => note.actionRequired && !note.actionTaken);

    // Determine progress trend
    let progressTrend: 'improving' | 'stable' | 'declining';
    if (academicPerformance.recentTrend === 'improving' && attendanceRate > 85) {
      progressTrend = 'improving';
    } else if (riskScore >= 4 || academicPerformance.recentTrend === 'declining') {
      progressTrend = 'declining';
    } else {
      progressTrend = 'stable';
    }

    return {
      studentId,
      studentName: `Student ${studentId}`, // In real implementation, fetch from student repository
      classId,
      className: 'Class Name', // In real implementation, fetch from class repository
      academicPerformance,
      homeworkProgress,
      attendanceSummary,
      overallRisk,
      riskFactors,
      strengths,
      recommendations,
      recentNotes,
      actionItems,
      progressTrend,
      lastUpdated: new Date(),
    };
  }

  async getClassProgressSummary(classId: string, teacherId: string): Promise<ClassProgressSummary> {
    await this.validateTeacherAccess(classId, teacherId);

    // Get enrolled students
    const enrollmentResult = await this.enrollmentRepository.findByClassId(classId);
    const enrollments = Array.isArray(enrollmentResult)
      ? enrollmentResult
      : (enrollmentResult as any)?.enrollments || [];

    const totalStudents = enrollments.length;

    // Get comprehensive progress for all students
    const studentProgresses = await Promise.all(
      enrollments.map(enrollment =>
        this.getComprehensiveStudentProgress(enrollment.studentId, classId, teacherId)
      )
    );

    // Calculate risk distribution
    const riskDistribution = studentProgresses.reduce(
      (acc, progress) => {
        acc[progress.overallRisk]++;
        return acc;
      },
      { low: 0, medium: 0, high: 0, critical: 0 }
    );

    // Get top alerts
    const attendanceAlerts = await this.attendanceService.getClassAttendanceReport(classId, teacherId);
    const atRiskAttendance = attendanceAlerts.filter(alert => alert.isAtRisk).slice(0, 5);

    const academicAlerts = studentProgresses
      .filter(p => p.academicPerformance.currentGPA < 2.5)
      .map(p => p.academicPerformance)
      .slice(0, 5);

    const homeworkAlerts = studentProgresses
      .filter(p => p.homeworkProgress.isAtRisk)
      .map(p => p.homeworkProgress)
      .slice(0, 5);

    const behavioralAlerts = Array.from(this.progressNotes.values())
      .filter(note =>
        note.classId === classId &&
        note.noteType === 'behavioral' &&
        note.priority === 'high'
      )
      .slice(0, 5);

    // Calculate averages
    const averageAttendanceRate = totalStudents > 0
      ? studentProgresses.reduce((sum, p) => sum + p.attendanceSummary.attendanceRate, 0) / totalStudents
      : 100;

    const averageGPA = totalStudents > 0
      ? studentProgresses.reduce((sum, p) => sum + p.academicPerformance.currentGPA, 0) / totalStudents
      : 0;

    const averageHomeworkRate = totalStudents > 0
      ? studentProgresses.reduce((sum, p) => sum + p.homeworkProgress.submissionRate, 0) / totalStudents
      : 100;

    // Get recent notes
    const allClassNotes = Array.from(this.progressNotes.values())
      .filter(note => note.classId === classId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const recentNotes = allClassNotes.slice(0, 10);
    const actionItemsCount = allClassNotes.filter(note => note.actionRequired && !note.actionTaken).length;

    return {
      classId,
      className: 'Class Name', // In real implementation, fetch from class repository
      totalStudents,
      lowRisk: riskDistribution.low,
      mediumRisk: riskDistribution.medium,
      highRisk: riskDistribution.high,
      criticalRisk: riskDistribution.critical,
      attendanceAlerts: atRiskAttendance,
      academicAlerts,
      homeworkAlerts,
      behavioralAlerts,
      averageAttendanceRate,
      averageGPA,
      averageHomeworkRate,
      recentNotes,
      actionItemsCount,
    };
  }

  async getTeacherProgressOverview(teacherId: string): Promise<{
    totalStudents: number;
    atRiskStudents: number;
    actionItemsCount: number;
    recentAlerts: {
      type: 'attendance' | 'academic' | 'homework' | 'behavioral';
      studentId: string;
      message: string;
      priority: string;
      classId: string;
    }[];
    classSummaries: {
      classId: string;
      className: string;
      riskDistribution: { low: number; medium: number; high: number; critical: number };
    }[];
  }> {
    const classes = await this.classRepository.findByTeacherId(teacherId);
    let totalStudents = 0;
    let atRiskStudents = 0;

    const classSummaries = [];
    const recentAlerts: {
      type: 'attendance' | 'academic' | 'homework' | 'behavioral';
      studentId: string;
      message: string;
      priority: string;
      classId: string;
    }[] = [];

    for (const classEntity of classes) {
      const classSummary = await this.getClassProgressSummary(classEntity.id, teacherId);
      totalStudents += classSummary.totalStudents;
      atRiskStudents += classSummary.highRisk + classSummary.criticalRisk;

      classSummaries.push({
        classId: classEntity.id,
        className: classEntity.name,
        riskDistribution: {
          low: classSummary.lowRisk,
          medium: classSummary.mediumRisk,
          high: classSummary.highRisk,
          critical: classSummary.criticalRisk,
        },
      });

      // Add alerts from this class
      classSummary.attendanceAlerts.forEach(alert => {
        if (alert.isAtRisk) {
          recentAlerts.push({
            type: 'attendance',
            studentId: alert.studentId,
            message: `Poor attendance: ${alert.attendanceRate.toFixed(1)}%`,
            priority: alert.attendanceRate < 60 ? 'high' : 'medium',
            classId: classEntity.id,
          });
        }
      });

      classSummary.academicAlerts.forEach(alert => {
        recentAlerts.push({
          type: 'academic',
          studentId: alert.studentId,
          message: `Low GPA: ${alert.currentGPA.toFixed(2)}`,
          priority: alert.currentGPA < 2.0 ? 'high' : 'medium',
          classId: classEntity.id,
        });
      });

      classSummary.homeworkAlerts.forEach(alert => {
        recentAlerts.push({
          type: 'homework',
          studentId: alert.studentId,
          message: `Poor homework completion: ${alert.submissionRate.toFixed(1)}%`,
          priority: alert.submissionRate < 50 ? 'high' : 'medium',
          classId: classEntity.id,
        });
      });
    }

    const actionItemsCount = Array.from(this.progressNotes.values())
      .filter(note => note.teacherId === teacherId && note.actionRequired && !note.actionTaken)
      .length;

    // Sort alerts by priority and limit to 20
    recentAlerts.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return (priorityOrder[b.priority as keyof typeof priorityOrder] || 0) -
             (priorityOrder[a.priority as keyof typeof priorityOrder] || 0);
    });

    return {
      totalStudents,
      atRiskStudents,
      actionItemsCount,
      recentAlerts: recentAlerts.slice(0, 20),
      classSummaries,
    };
  }

  private async validateTeacherAccess(classId: string, teacherId: string): Promise<void> {
    const classEntity = await this.classRepository.findById(classId);

    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    if (classEntity.teacherId !== teacherId) {
      throw new ForbiddenException('You do not have access to this class');
    }
  }
}