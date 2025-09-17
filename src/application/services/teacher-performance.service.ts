import { Injectable, Inject } from '@nestjs/common';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { IAttendanceRepository } from '@domain/interfaces/repositories/education/attendance-repository.interface';
import { IHomeworkRepository } from '@domain/interfaces/repositories/education/homework-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';

export interface TeacherPerformanceMetrics {
  teacherId: string;
  teacherName: string;
  overallScore: number;
  metrics: TeacherMetrics;
  classPerformance: TeacherClassPerformance[];
  strengths: string[];
  areasForImprovement: string[];
  recommendedActions: string[];
  performanceTrend: 'improving' | 'declining' | 'stable';
}

export interface TeacherMetrics {
  attendanceRate: number;
  homeworkCompletionRate: number;
  averageStudentGrade: number;
  classEngagement: number;
  punctuality: number;
  sessionsConducted: number;
  totalStudents: number;
  retentionRate: number;
  feedbackScore: number;
}

export interface TeacherClassPerformance {
  classId: string;
  className: string;
  studentCount: number;
  attendanceRate: number;
  homeworkCompletionRate: number;
  averageGrade: number;
  sessionsConducted: number;
  totalSessions: number;
  retentionRate: number;
}

export interface TeacherComparison {
  teachers: TeacherComparisonData[];
  averages: TeacherMetrics;
  topPerformers: TopPerformer[];
  improvementNeeded: ImprovementNeeded[];
}

export interface TeacherComparisonData {
  teacherId: string;
  teacherName: string;
  overallScore: number;
  rank: number;
  attendanceRate: number;
  homeworkCompletionRate: number;
  averageStudentGrade: number;
  totalStudents: number;
  performanceTrend: 'improving' | 'declining' | 'stable';
}

export interface TopPerformer {
  teacherId: string;
  teacherName: string;
  category: string;
  score: number;
  achievement: string;
}

export interface ImprovementNeeded {
  teacherId: string;
  teacherName: string;
  category: string;
  score: number;
  issue: string;
  recommendation: string;
}

export interface TeacherWorkloadAnalysis {
  teacherId: string;
  teacherName: string;
  totalClasses: number;
  totalStudents: number;
  weeklyHours: number;
  sessionsPerWeek: number;
  workloadLevel: 'light' | 'optimal' | 'heavy' | 'overloaded';
  efficiency: number;
  burnoutRisk: 'low' | 'medium' | 'high';
  recommendations: string[];
}

@Injectable()
export class TeacherPerformanceService {
  constructor(
    @Inject('IClassRepository')
    private readonly classRepository: IClassRepository,
    @Inject('IClassSessionRepository')
    private readonly sessionRepository: IClassSessionRepository,
    @Inject('IAttendanceRepository')
    private readonly attendanceRepository: IAttendanceRepository,
    @Inject('IHomeworkRepository')
    private readonly homeworkRepository: IHomeworkRepository,
    @Inject('IStudentRepository')
    private readonly studentRepository: IStudentRepository,
  ) {}

  async getTeacherPerformanceMetrics(teacherId: string, startDate?: Date, endDate?: Date): Promise<TeacherPerformanceMetrics> {
    const dateFilter = this.createDateFilter(startDate, endDate);

    const [
      teacherClasses,
      teacherSessions,
      metrics,
      classPerformance,
    ] = await Promise.all([
      this.getTeacherClasses(teacherId),
      this.getTeacherSessions(teacherId, dateFilter),
      this.calculateTeacherMetrics(teacherId, dateFilter),
      this.getClassPerformance(teacherId, dateFilter),
    ]);

    const overallScore = this.calculateOverallScore(metrics);
    const analysis = this.analyzePerformance(metrics);
    const trend = this.determineTrend(metrics); // Simplified - would need historical data

    return {
      teacherId,
      teacherName: 'Teacher Name', // Would get from teacher service/profile
      overallScore,
      metrics,
      classPerformance,
      strengths: analysis.strengths,
      areasForImprovement: analysis.areasForImprovement,
      recommendedActions: analysis.recommendedActions,
      performanceTrend: trend,
    };
  }

  async getTeacherComparison(startDate?: Date, endDate?: Date): Promise<TeacherComparison> {
    const dateFilter = this.createDateFilter(startDate, endDate);

    // Get all active teachers from classes
    const { classes } = await this.classRepository.findAll({ status: 'active' });
    const teacherIds = [...new Set(classes.map(c => c.teacherId))];

    const teacherMetrics = await Promise.all(
      teacherIds.map(async (teacherId) => {
        const metrics = await this.calculateTeacherMetrics(teacherId, dateFilter);
        const overallScore = this.calculateOverallScore(metrics);
        return {
          teacherId,
          teacherName: 'Teacher Name', // Would get from teacher service
          overallScore,
          metrics,
        };
      })
    );

    // Calculate averages
    const averages = this.calculateAverageMetrics(teacherMetrics.map(t => t.metrics));

    // Rank teachers
    const rankedTeachers = teacherMetrics
      .sort((a, b) => b.overallScore - a.overallScore)
      .map((teacher, index) => ({
        teacherId: teacher.teacherId,
        teacherName: teacher.teacherName,
        overallScore: teacher.overallScore,
        rank: index + 1,
        attendanceRate: teacher.metrics.attendanceRate,
        homeworkCompletionRate: teacher.metrics.homeworkCompletionRate,
        averageStudentGrade: teacher.metrics.averageStudentGrade,
        totalStudents: teacher.metrics.totalStudents,
        performanceTrend: 'stable' as const, // Simplified
      }));

    // Identify top performers and those needing improvement
    const topPerformers = this.identifyTopPerformers(teacherMetrics);
    const improvementNeeded = this.identifyImprovementNeeded(teacherMetrics);

    return {
      teachers: rankedTeachers,
      averages,
      topPerformers,
      improvementNeeded,
    };
  }

  async getTeacherWorkloadAnalysis(teacherId: string): Promise<TeacherWorkloadAnalysis> {
    const teacherClasses = await this.getTeacherClasses(teacherId);
    const totalClasses = teacherClasses.length;
    const totalStudents = teacherClasses.reduce((sum, cls) => sum + cls.currentStudents, 0);

    // Calculate weekly hours based on class schedules
    let weeklyHours = 0;
    let sessionsPerWeek = 0;

    teacherClasses.forEach(cls => {
      const daysPerWeek = cls.schedule.dayOfWeek.length;
      const [startHour, startMinute] = cls.schedule.startTime.split(':').map(Number);
      const [endHour, endMinute] = cls.schedule.endTime.split(':').map(Number);
      const hoursPerSession = (endHour + endMinute/60) - (startHour + startMinute/60);

      weeklyHours += daysPerWeek * hoursPerSession;
      sessionsPerWeek += daysPerWeek;
    });

    // Determine workload level
    let workloadLevel: 'light' | 'optimal' | 'heavy' | 'overloaded';
    if (weeklyHours < 15) {
      workloadLevel = 'light';
    } else if (weeklyHours <= 25) {
      workloadLevel = 'optimal';
    } else if (weeklyHours <= 35) {
      workloadLevel = 'heavy';
    } else {
      workloadLevel = 'overloaded';
    }

    // Calculate efficiency (students per hour)
    const efficiency = weeklyHours > 0 ? totalStudents / weeklyHours : 0;

    // Determine burnout risk
    let burnoutRisk: 'low' | 'medium' | 'high';
    if (weeklyHours > 35 || totalClasses > 8) {
      burnoutRisk = 'high';
    } else if (weeklyHours > 25 || totalClasses > 5) {
      burnoutRisk = 'medium';
    } else {
      burnoutRisk = 'low';
    }

    // Generate recommendations
    const recommendations = this.generateWorkloadRecommendations(workloadLevel, burnoutRisk, efficiency);

    return {
      teacherId,
      teacherName: 'Teacher Name', // Would get from teacher service
      totalClasses,
      totalStudents,
      weeklyHours: Math.round(weeklyHours * 10) / 10,
      sessionsPerWeek,
      workloadLevel,
      efficiency: Math.round(efficiency * 10) / 10,
      burnoutRisk,
      recommendations,
    };
  }

  private async getTeacherClasses(teacherId: string) {
    const { classes } = await this.classRepository.findAll({ teacherId });
    return classes;
  }

  private async getTeacherSessions(teacherId: string, dateFilter: any) {
    return await this.sessionRepository.findByTeacherId(teacherId);
  }

  private async calculateTeacherMetrics(teacherId: string, dateFilter: any): Promise<TeacherMetrics> {
    const [
      teacherClasses,
      teacherSessions,
      attendanceRecords,
      homeworks,
      submissions,
    ] = await Promise.all([
      this.getTeacherClasses(teacherId),
      this.getTeacherSessions(teacherId, dateFilter),
      this.getTeacherAttendanceData(teacherId, dateFilter),
      this.getTeacherHomeworks(teacherId, dateFilter),
      this.getTeacherHomeworkSubmissions(teacherId, dateFilter),
    ]);

    // Calculate attendance rate
    const attendedCount = attendanceRecords.filter(a => a.status === 'present' || a.status === 'late').length;
    const attendanceRate = attendanceRecords.length > 0 ? (attendedCount / attendanceRecords.length) * 100 : 0;

    // Calculate homework completion rate
    const submittedHomeworks = submissions.filter(s => s.status !== 'not_submitted').length;
    const totalHomeworkAssignments = submissions.length;
    const homeworkCompletionRate = totalHomeworkAssignments > 0 ? (submittedHomeworks / totalHomeworkAssignments) * 100 : 0;

    // Calculate average student grade
    const gradedSubmissions = submissions.filter(s => s.grade !== undefined);
    const averageStudentGrade = gradedSubmissions.length > 0
      ? gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / gradedSubmissions.length
      : 0;

    // Calculate class engagement (based on attendance and homework completion)
    const classEngagement = (attendanceRate + homeworkCompletionRate) / 2;

    // Calculate punctuality (sessions conducted on time)
    const onTimeSessions = teacherSessions.filter(s => s.status !== 'cancelled').length;
    const punctuality = teacherSessions.length > 0 ? (onTimeSessions / teacherSessions.length) * 100 : 0;

    // Calculate retention rate (simplified - would need enrollment data over time)
    const totalStudents = teacherClasses.reduce((sum, cls) => sum + cls.currentStudents, 0);
    const retentionRate = 95; // Simplified - would calculate actual retention

    // Calculate feedback score (simplified - would need actual student feedback)
    const feedbackScore = (attendanceRate + homeworkCompletionRate + averageStudentGrade * 10) / 3;

    return {
      attendanceRate,
      homeworkCompletionRate,
      averageStudentGrade,
      classEngagement,
      punctuality,
      sessionsConducted: onTimeSessions,
      totalStudents,
      retentionRate,
      feedbackScore,
    };
  }

  private async getClassPerformance(teacherId: string, dateFilter: any): Promise<TeacherClassPerformance[]> {
    const teacherClasses = await this.getTeacherClasses(teacherId);
    const performance: TeacherClassPerformance[] = [];

    for (const cls of teacherClasses) {
      const [
        classAttendance,
        classHomeworkSubmissions,
        classSessions,
      ] = await Promise.all([
        this.getClassAttendanceData(cls.id, dateFilter),
        this.getClassHomeworkSubmissions(cls.id, dateFilter),
        this.getClassSessions(cls.id, dateFilter),
      ]);

      const attendedCount = classAttendance.filter(a => a.status === 'present' || a.status === 'late').length;
      const attendanceRate = classAttendance.length > 0 ? (attendedCount / classAttendance.length) * 100 : 0;

      const submittedHomeworks = classHomeworkSubmissions.filter(s => s.status !== 'not_submitted').length;
      const homeworkCompletionRate = classHomeworkSubmissions.length > 0
        ? (submittedHomeworks / classHomeworkSubmissions.length) * 100
        : 0;

      const gradedSubmissions = classHomeworkSubmissions.filter(s => s.grade !== undefined);
      const averageGrade = gradedSubmissions.length > 0
        ? gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / gradedSubmissions.length
        : 0;

      const sessionsConducted = classSessions.filter(s => s.status !== 'cancelled').length;
      const totalSessions = classSessions.length;

      performance.push({
        classId: cls.id,
        className: cls.name,
        studentCount: cls.currentStudents,
        attendanceRate,
        homeworkCompletionRate,
        averageGrade,
        sessionsConducted,
        totalSessions,
        retentionRate: 95, // Simplified
      });
    }

    return performance;
  }

  private calculateOverallScore(metrics: TeacherMetrics): number {
    // Weighted scoring system
    const weights = {
      attendanceRate: 0.25,
      homeworkCompletionRate: 0.20,
      averageStudentGrade: 0.20,
      classEngagement: 0.15,
      punctuality: 0.10,
      retentionRate: 0.10,
    };

    const score =
      (metrics.attendanceRate * weights.attendanceRate) +
      (metrics.homeworkCompletionRate * weights.homeworkCompletionRate) +
      (metrics.averageStudentGrade * 10 * weights.averageStudentGrade) + // Grade out of 10
      (metrics.classEngagement * weights.classEngagement) +
      (metrics.punctuality * weights.punctuality) +
      (metrics.retentionRate * weights.retentionRate);

    return Math.round(score * 10) / 10;
  }

  private analyzePerformance(metrics: TeacherMetrics): {
    strengths: string[];
    areasForImprovement: string[];
    recommendedActions: string[];
  } {
    const strengths: string[] = [];
    const areasForImprovement: string[] = [];
    const recommendedActions: string[] = [];

    // Analyze each metric
    if (metrics.attendanceRate >= 90) {
      strengths.push('Excellent student attendance in classes');
    } else if (metrics.attendanceRate < 70) {
      areasForImprovement.push('Low student attendance rate');
      recommendedActions.push('Review teaching engagement strategies and class content');
    }

    if (metrics.homeworkCompletionRate >= 85) {
      strengths.push('High homework completion rates');
    } else if (metrics.homeworkCompletionRate < 60) {
      areasForImprovement.push('Low homework completion rates');
      recommendedActions.push('Review homework difficulty and provide clearer instructions');
    }

    if (metrics.averageStudentGrade >= 8) {
      strengths.push('Strong student academic performance');
    } else if (metrics.averageStudentGrade < 6) {
      areasForImprovement.push('Student grades below expectations');
      recommendedActions.push('Consider additional support materials and review teaching methods');
    }

    if (metrics.punctuality >= 95) {
      strengths.push('Excellent punctuality and session management');
    } else if (metrics.punctuality < 85) {
      areasForImprovement.push('Session management and punctuality issues');
      recommendedActions.push('Improve time management and session planning');
    }

    // Default recommendations if no specific issues
    if (recommendedActions.length === 0 && strengths.length > 0) {
      recommendedActions.push('Continue current teaching practices and consider mentoring other teachers');
    }

    return { strengths, areasForImprovement, recommendedActions };
  }

  private determineTrend(metrics: TeacherMetrics): 'improving' | 'declining' | 'stable' {
    // Simplified trend calculation - would need historical data for accurate trend
    const overallScore = this.calculateOverallScore(metrics);

    if (overallScore >= 85) {
      return 'stable';
    } else if (overallScore >= 70) {
      return 'stable';
    } else {
      return 'declining';
    }
  }

  private calculateAverageMetrics(metricsArray: TeacherMetrics[]): TeacherMetrics {
    if (metricsArray.length === 0) {
      return {
        attendanceRate: 0,
        homeworkCompletionRate: 0,
        averageStudentGrade: 0,
        classEngagement: 0,
        punctuality: 0,
        sessionsConducted: 0,
        totalStudents: 0,
        retentionRate: 0,
        feedbackScore: 0,
      };
    }

    const totals = metricsArray.reduce((acc, metrics) => ({
      attendanceRate: acc.attendanceRate + metrics.attendanceRate,
      homeworkCompletionRate: acc.homeworkCompletionRate + metrics.homeworkCompletionRate,
      averageStudentGrade: acc.averageStudentGrade + metrics.averageStudentGrade,
      classEngagement: acc.classEngagement + metrics.classEngagement,
      punctuality: acc.punctuality + metrics.punctuality,
      sessionsConducted: acc.sessionsConducted + metrics.sessionsConducted,
      totalStudents: acc.totalStudents + metrics.totalStudents,
      retentionRate: acc.retentionRate + metrics.retentionRate,
      feedbackScore: acc.feedbackScore + metrics.feedbackScore,
    }));

    const count = metricsArray.length;

    return {
      attendanceRate: Math.round((totals.attendanceRate / count) * 10) / 10,
      homeworkCompletionRate: Math.round((totals.homeworkCompletionRate / count) * 10) / 10,
      averageStudentGrade: Math.round((totals.averageStudentGrade / count) * 10) / 10,
      classEngagement: Math.round((totals.classEngagement / count) * 10) / 10,
      punctuality: Math.round((totals.punctuality / count) * 10) / 10,
      sessionsConducted: Math.round(totals.sessionsConducted / count),
      totalStudents: Math.round(totals.totalStudents / count),
      retentionRate: Math.round((totals.retentionRate / count) * 10) / 10,
      feedbackScore: Math.round((totals.feedbackScore / count) * 10) / 10,
    };
  }

  private identifyTopPerformers(teacherMetrics: any[]): TopPerformer[] {
    const topPerformers: TopPerformer[] = [];

    // Find top performer in each category
    const categories = [
      { key: 'attendanceRate', name: 'Student Attendance' },
      { key: 'homeworkCompletionRate', name: 'Homework Completion' },
      { key: 'averageStudentGrade', name: 'Student Grades' },
      { key: 'punctuality', name: 'Punctuality' },
    ];

    categories.forEach(category => {
      const sorted = teacherMetrics.sort((a, b) =>
        b.metrics[category.key] - a.metrics[category.key]
      );

      if (sorted.length > 0 && sorted[0].metrics[category.key] > 80) {
        topPerformers.push({
          teacherId: sorted[0].teacherId,
          teacherName: sorted[0].teacherName,
          category: category.name,
          score: sorted[0].metrics[category.key],
          achievement: `Top ${category.name} (${sorted[0].metrics[category.key].toFixed(1)}%)`,
        });
      }
    });

    return topPerformers;
  }

  private identifyImprovementNeeded(teacherMetrics: any[]): ImprovementNeeded[] {
    const improvements: ImprovementNeeded[] = [];

    teacherMetrics.forEach(teacher => {
      const metrics = teacher.metrics;

      if (metrics.attendanceRate < 70) {
        improvements.push({
          teacherId: teacher.teacherId,
          teacherName: teacher.teacherName,
          category: 'Student Attendance',
          score: metrics.attendanceRate,
          issue: 'Low student attendance in classes',
          recommendation: 'Review class engagement and teaching methods',
        });
      }

      if (metrics.homeworkCompletionRate < 60) {
        improvements.push({
          teacherId: teacher.teacherId,
          teacherName: teacher.teacherName,
          category: 'Homework Completion',
          score: metrics.homeworkCompletionRate,
          issue: 'Students not completing homework assignments',
          recommendation: 'Simplify assignments and provide clearer instructions',
        });
      }

      if (metrics.averageStudentGrade < 6) {
        improvements.push({
          teacherId: teacher.teacherId,
          teacherName: teacher.teacherName,
          category: 'Student Grades',
          score: metrics.averageStudentGrade,
          issue: 'Student academic performance below expectations',
          recommendation: 'Provide additional support and review curriculum delivery',
        });
      }
    });

    return improvements.sort((a, b) => a.score - b.score);
  }

  private generateWorkloadRecommendations(workloadLevel: string, burnoutRisk: string, efficiency: number): string[] {
    const recommendations: string[] = [];

    switch (workloadLevel) {
      case 'light':
        recommendations.push('Consider taking on additional classes or responsibilities');
        break;
      case 'heavy':
        recommendations.push('Monitor for signs of burnout and consider workload redistribution');
        break;
      case 'overloaded':
        recommendations.push('Urgent: Reduce class load or redistribute responsibilities');
        recommendations.push('Implement time management strategies');
        break;
    }

    if (burnoutRisk === 'high') {
      recommendations.push('Schedule regular breaks and consider vacation time');
      recommendations.push('Seek support from administration for workload management');
    }

    if (efficiency < 5) {
      recommendations.push('Focus on larger class sizes rather than many small classes');
    }

    return recommendations;
  }

  // Helper methods for data retrieval
  private async getTeacherAttendanceData(teacherId: string, dateFilter: any) {
    // Note: Simplified - would need findByRecordedBy method in attendance repository
    return [];
  }

  private async getTeacherHomeworks(teacherId: string, dateFilter: any) {
    return await this.homeworkRepository.findByTeacherId(teacherId);
  }

  private async getTeacherHomeworkSubmissions(teacherId: string, dateFilter: any) {
    // Note: Simplified - would use homework submission repository in full implementation
    return [];
  }

  private async getClassAttendanceData(classId: string, dateFilter: any) {
    return await this.attendanceRepository.findByClassId(classId);
  }

  private async getClassHomeworkSubmissions(classId: string, dateFilter: any) {
    // Note: Simplified - would use homework submission repository in full implementation
    return [];
  }

  private async getClassSessions(classId: string, dateFilter: any) {
    return await this.sessionRepository.findByClassId(classId);
  }

  private createDateFilter(startDate?: Date, endDate?: Date): any {
    const filter: any = {};
    if (startDate) filter.startDate = startDate;
    if (endDate) filter.endDate = endDate;
    return filter;
  }
}