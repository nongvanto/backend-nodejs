import { Injectable, Inject } from '@nestjs/common';
import { IHomeworkRepository } from '@domain/interfaces/repositories/education/homework-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { Homework, HomeworkSubmission } from '@domain/entities/education/Homework';

export interface HomeworkAnalytics {
  overallStats: HomeworkOverallStats;
  classBreakdown: ClassHomeworkBreakdown[];
  studentPerformance: StudentHomeworkPerformance[];
  completionTrends: HomeworkCompletionTrend[];
  assignmentAnalysis: AssignmentAnalysis[];
}

export interface HomeworkOverallStats {
  totalAssignments: number;
  totalSubmissions: number;
  overallCompletionRate: number;
  averageGrade: number;
  onTimeSubmissions: number;
  lateSubmissions: number;
  notSubmittedCount: number;
  averageCompletionTime: number; // in days
}

export interface ClassHomeworkBreakdown {
  classId: string;
  className: string;
  totalAssignments: number;
  totalSubmissions: number;
  completionRate: number;
  averageGrade: number;
  onTimeRate: number;
  lateSubmissionRate: number;
  studentsAtRisk: number; // students with <70% completion
  trend: 'improving' | 'declining' | 'stable';
}

export interface StudentHomeworkPerformance {
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  totalAssignments: number;
  submittedCount: number;
  completionRate: number;
  averageGrade: number;
  onTimeSubmissions: number;
  lateSubmissions: number;
  notSubmittedCount: number;
  riskLevel: 'high' | 'medium' | 'low';
  recommendedAction: string;
  lastSubmissionDate?: Date;
}

export interface HomeworkCompletionTrend {
  date: Date;
  assignmentsGiven: number;
  submissionsReceived: number;
  completionRate: number;
  averageGrade: number;
  onTimeRate: number;
}

export interface AssignmentAnalysis {
  homeworkId: string;
  title: string;
  type: string;
  classId: string;
  className: string;
  assignedDate: Date;
  dueDate: Date;
  totalStudents: number;
  submissionCount: number;
  completionRate: number;
  averageGrade: number;
  onTimeSubmissions: number;
  lateSubmissions: number;
  difficulty: 'easy' | 'medium' | 'hard';
  studentFeedback: string;
}

export interface HomeworkSubmissionDetails {
  homeworkId: string;
  title: string;
  description: string;
  dueDate: Date;
  submissions: SubmissionDetail[];
  stats: {
    totalStudents: number;
    submittedCount: number;
    gradedCount: number;
    averageGrade: number;
    completionRate: number;
    onTimeRate: number;
  };
}

export interface SubmissionDetail {
  studentId: string;
  studentName: string;
  submissionDate?: Date;
  grade?: number;
  status: 'not_submitted' | 'submitted' | 'graded' | 'late';
  isOnTime: boolean;
  feedback?: string;
}

@Injectable()
export class HomeworkAnalyticsService {
  constructor(
    @Inject('IHomeworkRepository')
    private readonly homeworkRepository: IHomeworkRepository,
    @Inject('IStudentRepository')
    private readonly studentRepository: IStudentRepository,
    @Inject('IClassRepository')
    private readonly classRepository: IClassRepository,
  ) {}

  async getHomeworkAnalytics(startDate?: Date, endDate?: Date): Promise<HomeworkAnalytics> {
    const dateFilter = this.createDateFilter(startDate, endDate);

    const [
      overallStats,
      classBreakdown,
      studentPerformance,
      completionTrends,
      assignmentAnalysis,
    ] = await Promise.all([
      this.calculateOverallStats(dateFilter),
      this.calculateClassBreakdown(dateFilter),
      this.analyzeStudentPerformance(dateFilter),
      this.calculateCompletionTrends(dateFilter),
      this.analyzeAssignments(dateFilter),
    ]);

    return {
      overallStats,
      classBreakdown,
      studentPerformance,
      completionTrends,
      assignmentAnalysis,
    };
  }

  private async calculateOverallStats(dateFilter: any): Promise<HomeworkOverallStats> {
    const assignmentsResult = await this.homeworkRepository.findAll(dateFilter);
    const assignments = assignmentsResult.homeworks;
    // Note: Simplified - would need homework submission repository for full implementation
    const submissions: any[] = [];

    const totalAssignments = assignments.length;
    const totalSubmissions = submissions.filter(s => s.status !== 'not_submitted').length;
    const gradedSubmissions = submissions.filter(s => s.grade !== undefined);

    const averageGrade = gradedSubmissions.length > 0
      ? gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / gradedSubmissions.length
      : 0;

    const onTimeSubmissions = submissions.filter(s => {
      if (!s.submissionDate) return false;
      const homework = assignments.find(h => h.id === s.homeworkId);
      return homework && s.submissionDate <= homework.dueDate;
    }).length;

    const lateSubmissions = submissions.filter(s => s.status === 'late').length;
    const notSubmittedCount = submissions.filter(s => s.status === 'not_submitted').length;

    // Calculate average completion time
    const completedSubmissions = submissions.filter(s => s.submissionDate);
    const completionTimes = completedSubmissions.map(s => {
      const homework = assignments.find(h => h.id === s.homeworkId);
      if (!homework || !s.submissionDate) return 0;
      const timeDiff = s.submissionDate.getTime() - homework.assignedDate.getTime();
      return timeDiff / (1000 * 60 * 60 * 24); // Convert to days
    });

    const averageCompletionTime = completionTimes.length > 0
      ? completionTimes.reduce((sum, time) => sum + time, 0) / completionTimes.length
      : 0;

    const overallCompletionRate = totalAssignments > 0
      ? (totalSubmissions / (totalAssignments * this.getUniqueStudentCount(submissions))) * 100
      : 0;

    return {
      totalAssignments,
      totalSubmissions,
      overallCompletionRate,
      averageGrade,
      onTimeSubmissions,
      lateSubmissions,
      notSubmittedCount,
      averageCompletionTime,
    };
  }

  private async calculateClassBreakdown(dateFilter: any): Promise<ClassHomeworkBreakdown[]> {
    const assignmentsResult = await this.homeworkRepository.findAll(dateFilter);
    const assignments = assignmentsResult.homeworks;
    // Note: Simplified - would need homework submission repository for full implementation
    const submissions: any[] = [];

    const classMap = new Map<string, any>();

    // Group assignments by class
    assignments.forEach(assignment => {
      if (!classMap.has(assignment.classId)) {
        classMap.set(assignment.classId, {
          classId: assignment.classId,
          assignments: [],
          submissions: [],
          students: new Set(),
        });
      }
      classMap.get(assignment.classId).assignments.push(assignment);
    });

    // Add submissions to class data
    submissions.forEach(submission => {
      const assignment = assignments.find(a => a.id === submission.homeworkId);
      if (assignment && classMap.has(assignment.classId)) {
        const classData = classMap.get(assignment.classId);
        classData.submissions.push(submission);
        classData.students.add(submission.studentId);
      }
    });

    const breakdown: ClassHomeworkBreakdown[] = [];

    for (const [classId, classData] of classMap) {
      const classInfo = await this.classRepository.findById(classId);
      const className = classInfo?.name || 'Unknown Class';

      const totalAssignments = classData.assignments.length;
      const submittedSubmissions = classData.submissions.filter((s: any) => s.status !== 'not_submitted');
      const totalSubmissions = submittedSubmissions.length;

      const totalPossibleSubmissions = totalAssignments * classData.students.size;
      const completionRate = totalPossibleSubmissions > 0
        ? (totalSubmissions / totalPossibleSubmissions) * 100
        : 0;

      const gradedSubmissions = classData.submissions.filter((s: any) => s.grade !== undefined);
      const averageGrade = gradedSubmissions.length > 0
        ? gradedSubmissions.reduce((sum: number, s: any) => sum + (s.grade || 0), 0) / gradedSubmissions.length
        : 0;

      const onTimeSubmissions = classData.submissions.filter((s: any) => {
        if (!s.submissionDate) return false;
        const homework = classData.assignments.find((h: any) => h.id === s.homeworkId);
        return homework && s.submissionDate <= homework.dueDate;
      }).length;

      const onTimeRate = totalSubmissions > 0 ? (onTimeSubmissions / totalSubmissions) * 100 : 0;
      const lateSubmissionRate = totalSubmissions > 0
        ? (classData.submissions.filter((s: any) => s.status === 'late').length / totalSubmissions) * 100
        : 0;

      // Count students at risk (< 70% completion)
      const studentCompletionRates = new Map<string, number>();
      classData.students.forEach((studentId: string) => {
        const studentSubmissions = classData.submissions.filter((s: any) =>
          s.studentId === studentId && s.status !== 'not_submitted'
        ).length;
        const studentRate = totalAssignments > 0 ? (studentSubmissions / totalAssignments) * 100 : 0;
        studentCompletionRates.set(studentId, studentRate);
      });

      const studentsAtRisk = Array.from(studentCompletionRates.values()).filter(rate => rate < 70).length;

      // Determine trend (simplified)
      const trend = completionRate >= 85 ? 'stable' : completionRate >= 70 ? 'declining' : 'declining';

      breakdown.push({
        classId,
        className,
        totalAssignments,
        totalSubmissions,
        completionRate,
        averageGrade,
        onTimeRate,
        lateSubmissionRate,
        studentsAtRisk,
        trend,
      });
    }

    return breakdown.sort((a, b) => a.completionRate - b.completionRate);
  }

  private async analyzeStudentPerformance(dateFilter: any): Promise<StudentHomeworkPerformance[]> {
    const assignmentsResult = await this.homeworkRepository.findAll(dateFilter);
    const assignments = assignmentsResult.homeworks;
    // Note: Simplified - would need homework submission repository for full implementation
    const submissions: any[] = [];

    const studentMap = new Map<string, any>();

    // Group submissions by student
    submissions.forEach(submission => {
      const assignment = assignments.find(a => a.id === submission.homeworkId);
      if (!assignment) return;

      const key = `${submission.studentId}-${assignment.classId}`;
      if (!studentMap.has(key)) {
        studentMap.set(key, {
          studentId: submission.studentId,
          classId: assignment.classId,
          assignments: new Set(),
          submissions: [],
        });
      }

      const studentData = studentMap.get(key);
      studentData.assignments.add(submission.homeworkId);
      studentData.submissions.push(submission);
    });

    // Add assignments to student data
    assignments.forEach(assignment => {
      for (const [key, studentData] of studentMap) {
        if (studentData.classId === assignment.classId) {
          studentData.assignments.add(assignment.id);
        }
      }
    });

    const performance: StudentHomeworkPerformance[] = [];

    for (const [key, studentData] of studentMap) {
      const student = await this.studentRepository.findById(studentData.studentId);
      const classInfo = await this.classRepository.findById(studentData.classId);

      if (!student || !classInfo) continue;

      const totalAssignments = studentData.assignments.size;
      const submittedSubmissions = studentData.submissions.filter((s: any) => s.status !== 'not_submitted');
      const submittedCount = submittedSubmissions.length;
      const completionRate = totalAssignments > 0 ? (submittedCount / totalAssignments) * 100 : 0;

      const gradedSubmissions = studentData.submissions.filter((s: any) => s.grade !== undefined);
      const averageGrade = gradedSubmissions.length > 0
        ? gradedSubmissions.reduce((sum: number, s: any) => sum + (s.grade || 0), 0) / gradedSubmissions.length
        : 0;

      const onTimeSubmissions = studentData.submissions.filter((s: any) => {
        if (!s.submissionDate) return false;
        const homework = assignments.find(h => h.id === s.homeworkId);
        return homework && s.submissionDate <= homework.dueDate;
      }).length;

      const lateSubmissions = studentData.submissions.filter((s: any) => s.status === 'late').length;
      const notSubmittedCount = totalAssignments - submittedCount;

      // Determine risk level and action
      let riskLevel: 'high' | 'medium' | 'low';
      let recommendedAction: string;

      if (completionRate < 50) {
        riskLevel = 'high';
        recommendedAction = 'Immediate intervention - contact student and parents about homework completion';
      } else if (completionRate < 70) {
        riskLevel = 'medium';
        recommendedAction = 'Monitor closely - provide additional homework support';
      } else if (completionRate < 85) {
        riskLevel = 'low';
        recommendedAction = 'Gentle reminder about consistent homework submission';
      } else {
        continue; // Skip students with good performance
      }

      const lastSubmissionDate = studentData.submissions
        .filter((s: any) => s.submissionDate)
        .sort((a: any, b: any) => b.submissionDate.getTime() - a.submissionDate.getTime())[0]?.submissionDate;

      performance.push({
        studentId: studentData.studentId,
        studentName: `${student.name} ${student.lastname}`,
        classId: studentData.classId,
        className: classInfo.name,
        totalAssignments,
        submittedCount,
        completionRate,
        averageGrade,
        onTimeSubmissions,
        lateSubmissions,
        notSubmittedCount,
        riskLevel,
        recommendedAction,
        lastSubmissionDate,
      });
    }

    return performance.sort((a, b) => {
      const riskOrder = { high: 3, medium: 2, low: 1 };
      if (riskOrder[a.riskLevel] !== riskOrder[b.riskLevel]) {
        return riskOrder[b.riskLevel] - riskOrder[a.riskLevel];
      }
      return a.completionRate - b.completionRate;
    });
  }

  private async calculateCompletionTrends(dateFilter: any): Promise<HomeworkCompletionTrend[]> {
    const assignmentsResult = await this.homeworkRepository.findAll(dateFilter);
    const assignments = assignmentsResult.homeworks;
    // Note: Simplified - would need homework submission repository for full implementation
    const submissions: any[] = [];

    const dailyMap = new Map<string, any>();

    // Group assignments by assigned date
    assignments.forEach(assignment => {
      const dateKey = assignment.assignedDate.toISOString().split('T')[0];
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, {
          date: new Date(dateKey),
          assignmentsGiven: 0,
          submissions: [],
        });
      }
      dailyMap.get(dateKey).assignmentsGiven++;
    });

    // Add submissions to daily data
    submissions.forEach(submission => {
      if (!submission.submissionDate) return;

      const dateKey = submission.submissionDate.toISOString().split('T')[0];
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, {
          date: new Date(dateKey),
          assignmentsGiven: 0,
          submissions: [],
        });
      }
      dailyMap.get(dateKey).submissions.push(submission);
    });

    const trends: HomeworkCompletionTrend[] = [];

    for (const [dateKey, dayData] of dailyMap) {
      const submissionsReceived = dayData.submissions.filter((s: any) => s.status !== 'not_submitted').length;
      const totalExpected = dayData.assignmentsGiven; // Simplified - would need student count per assignment
      const completionRate = totalExpected > 0 ? (submissionsReceived / totalExpected) * 100 : 0;

      const gradedSubmissions = dayData.submissions.filter((s: any) => s.grade !== undefined);
      const averageGrade = gradedSubmissions.length > 0
        ? gradedSubmissions.reduce((sum: number, s: any) => sum + (s.grade || 0), 0) / gradedSubmissions.length
        : 0;

      const onTimeSubmissions = dayData.submissions.filter((s: any) => {
        if (!s.submissionDate) return false;
        const homework = assignments.find(h => h.id === s.homeworkId);
        return homework && s.submissionDate <= homework.dueDate;
      }).length;

      const onTimeRate = submissionsReceived > 0 ? (onTimeSubmissions / submissionsReceived) * 100 : 0;

      trends.push({
        date: dayData.date,
        assignmentsGiven: dayData.assignmentsGiven,
        submissionsReceived,
        completionRate,
        averageGrade,
        onTimeRate,
      });
    }

    return trends.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  private async analyzeAssignments(dateFilter: any): Promise<AssignmentAnalysis[]> {
    const assignmentsResult = await this.homeworkRepository.findAll(dateFilter);
    const assignments = assignmentsResult.homeworks;
    // Note: Simplified - would need homework submission repository for full implementation
    const submissions: any[] = [];

    const analysis: AssignmentAnalysis[] = [];

    for (const assignment of assignments) {
      const classInfo = await this.classRepository.findById(assignment.classId);
      const assignmentSubmissions = submissions.filter(s => s.homeworkId === assignment.id);

      const submittedSubmissions = assignmentSubmissions.filter(s => s.status !== 'not_submitted');
      const gradedSubmissions = assignmentSubmissions.filter(s => s.grade !== undefined);

      const totalStudents = new Set(assignmentSubmissions.map(s => s.studentId)).size;
      const submissionCount = submittedSubmissions.length;
      const completionRate = totalStudents > 0 ? (submissionCount / totalStudents) * 100 : 0;

      const averageGrade = gradedSubmissions.length > 0
        ? gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / gradedSubmissions.length
        : 0;

      const onTimeSubmissions = submittedSubmissions.filter(s =>
        s.submissionDate && s.submissionDate <= assignment.dueDate
      ).length;

      const lateSubmissions = assignmentSubmissions.filter(s => s.status === 'late').length;

      // Determine difficulty based on completion rate and average grade
      let difficulty: 'easy' | 'medium' | 'hard';
      if (completionRate >= 80 && averageGrade >= 8) {
        difficulty = 'easy';
      } else if (completionRate >= 60 && averageGrade >= 6) {
        difficulty = 'medium';
      } else {
        difficulty = 'hard';
      }

      // Generate student feedback summary
      const studentFeedback = this.generateAssignmentFeedback(completionRate, averageGrade, onTimeSubmissions, submissionCount);

      analysis.push({
        homeworkId: assignment.id,
        title: assignment.title,
        type: assignment.type,
        classId: assignment.classId,
        className: classInfo?.name || 'Unknown Class',
        assignedDate: assignment.assignedDate,
        dueDate: assignment.dueDate,
        totalStudents,
        submissionCount,
        completionRate,
        averageGrade,
        onTimeSubmissions,
        lateSubmissions,
        difficulty,
        studentFeedback,
      });
    }

    return analysis.sort((a, b) => a.completionRate - b.completionRate);
  }

  async getHomeworkSubmissionDetails(homeworkId: string): Promise<HomeworkSubmissionDetails> {
    const assignment = await this.homeworkRepository.findById(homeworkId);
    if (!assignment) {
      throw new Error('Homework assignment not found');
    }

    // Note: Simplified - would use homework submission repository in full implementation
    const submissions: any[] = [];
    const uniqueStudents = new Set(submissions.map(s => s.studentId));
    const totalStudents = uniqueStudents.size;

    const submissionDetails: SubmissionDetail[] = [];

    for (const submission of submissions) {
      const student = await this.studentRepository.findById(submission.studentId);
      if (!student) continue;

      const isOnTime = submission.submissionDate
        ? submission.submissionDate <= assignment.dueDate
        : false;

      submissionDetails.push({
        studentId: submission.studentId,
        studentName: `${student.name} ${student.lastname}`,
        submissionDate: submission.submissionDate,
        grade: submission.grade,
        status: submission.status,
        isOnTime,
        feedback: submission.feedback,
      });
    }

    const submittedCount = submissions.filter(s => s.status !== 'not_submitted').length;
    const gradedCount = submissions.filter(s => s.grade !== undefined).length;
    const averageGrade = gradedCount > 0
      ? submissions.filter(s => s.grade !== undefined).reduce((sum, s) => sum + (s.grade || 0), 0) / gradedCount
      : 0;
    const completionRate = totalStudents > 0 ? (submittedCount / totalStudents) * 100 : 0;
    const onTimeSubmissions = submissions.filter(s =>
      s.submissionDate && s.submissionDate <= assignment.dueDate
    ).length;
    const onTimeRate = submittedCount > 0 ? (onTimeSubmissions / submittedCount) * 100 : 0;

    return {
      homeworkId: assignment.id,
      title: assignment.title,
      description: assignment.description,
      dueDate: assignment.dueDate,
      submissions: submissionDetails.sort((a, b) => {
        if (a.submissionDate && b.submissionDate) {
          return b.submissionDate.getTime() - a.submissionDate.getTime();
        }
        return a.studentName.localeCompare(b.studentName);
      }),
      stats: {
        totalStudents,
        submittedCount,
        gradedCount,
        averageGrade,
        completionRate,
        onTimeRate,
      },
    };
  }

  private getUniqueStudentCount(submissions: HomeworkSubmission[]): number {
    return new Set(submissions.map(s => s.studentId)).size;
  }

  private generateAssignmentFeedback(completionRate: number, averageGrade: number, onTimeSubmissions: number, totalSubmissions: number): string {
    const onTimeRate = totalSubmissions > 0 ? (onTimeSubmissions / totalSubmissions) * 100 : 0;

    if (completionRate >= 90 && averageGrade >= 8 && onTimeRate >= 80) {
      return 'Excellent assignment - high completion and quality';
    } else if (completionRate >= 70 && averageGrade >= 6) {
      return 'Good assignment - consider reviewing difficult concepts';
    } else if (completionRate < 50) {
      return 'Low completion rate - assignment may be too difficult or unclear';
    } else if (averageGrade < 5) {
      return 'Low average grade - review teaching approach for this topic';
    } else if (onTimeRate < 50) {
      return 'Many late submissions - consider adjusting deadline or workload';
    } else {
      return 'Assignment needs review - check difficulty and clarity';
    }
  }

  private createDateFilter(startDate?: Date, endDate?: Date): any {
    const filter: any = {};
    if (startDate) filter.startDate = startDate;
    if (endDate) filter.endDate = endDate;
    return filter;
  }
}