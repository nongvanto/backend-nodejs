import { Injectable, Inject, NotFoundException, ForbiddenException } from '@nestjs/common';
import { IGradeRepository } from '@domain/interfaces/repositories/education/grade-repository.interface';
import { IAssessmentRepository } from '@domain/interfaces/repositories/education/assessment-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';

export interface StudentPerformance {
  studentId: string;
  studentName: string;
  currentGPA: number;
  totalAssignments: number;
  completedAssignments: number;
  averageScore: number;
  letterGrade: string;
  isAtRisk: boolean;
  recentTrend: 'improving' | 'declining' | 'stable';
  missedAssignments: number;
  lateSubmissions: number;
}

export interface ClassPerformanceAnalytics {
  classId: string;
  className: string;
  totalStudents: number;
  averageGPA: number;
  gradeDistribution: Record<string, number>;
  assessmentAverages: {
    assessmentId: string;
    assessmentTitle: string;
    average: number;
    submissions: number;
    missedSubmissions: number;
  }[];
  topPerformers: StudentPerformance[];
  atRiskStudents: StudentPerformance[];
}

export interface TeacherGradeOverview {
  totalClasses: number;
  totalStudents: number;
  pendingGrades: number;
  upcomingDeadlines: {
    assessmentId: string;
    title: string;
    dueDate: Date;
    pendingSubmissions: number;
  }[];
  recentActivity: {
    action: string;
    description: string;
    timestamp: Date;
  }[];
}

@Injectable()
export class GradeAnalyticsService {
  constructor(
    @Inject('IGradeRepository') private readonly gradeRepository: IGradeRepository,
    @Inject('IAssessmentRepository') private readonly assessmentRepository: IAssessmentRepository,
    @Inject('IClassRepository') private readonly classRepository: IClassRepository,
    @Inject('IEnrollmentRepository') private readonly enrollmentRepository: IEnrollmentRepository,
  ) {}

  async getClassPerformanceAnalytics(classId: string, teacherId: string): Promise<ClassPerformanceAnalytics> {
    await this.validateTeacherAccess(classId, teacherId);

    const classEntity = await this.classRepository.findById(classId);
    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    const [enrollmentResult, grades, assessments] = await Promise.all([
      this.enrollmentRepository.findByClassId(classId),
      this.gradeRepository.findByClassId(classId),
      this.assessmentRepository.findByClassAndTeacher(classId, teacherId),
    ]);

    // Handle enrollment result type
    const enrollments = Array.isArray(enrollmentResult)
      ? enrollmentResult
      : (enrollmentResult as any)?.enrollments || [];

    // Calculate student performances
    const studentPerformances = await Promise.all(
      enrollments.map(enrollment =>
        this.calculateStudentPerformance(enrollment.studentId, classId)
      )
    );

    // Calculate grade distribution
    const gradeDistribution: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    studentPerformances.forEach(student => {
      gradeDistribution[student.letterGrade] = (gradeDistribution[student.letterGrade] || 0) + 1;
    });

    // Calculate assessment averages
    const assessmentAverages = await Promise.all(
      assessments.map(async (assessment) => {
        const assessmentGrades = grades.filter(g => g.assessmentId === assessment.id);
        const average = assessmentGrades.length > 0
          ? assessmentGrades.reduce((sum, grade) => sum + grade.percentage, 0) / assessmentGrades.length
          : 0;

        return {
          assessmentId: assessment.id,
          assessmentTitle: assessment.title,
          average,
          submissions: assessmentGrades.length,
          missedSubmissions: enrollments.length - assessmentGrades.length,
        };
      })
    );

    // Identify top performers and at-risk students
    const sortedStudents = studentPerformances.sort((a, b) => b.currentGPA - a.currentGPA);
    const topPerformers = sortedStudents.slice(0, 5);
    const atRiskStudents = studentPerformances.filter(student => student.isAtRisk);

    const averageGPA = studentPerformances.length > 0
      ? studentPerformances.reduce((sum, student) => sum + student.currentGPA, 0) / studentPerformances.length
      : 0;

    return {
      classId,
      className: classEntity.name,
      totalStudents: enrollments.length,
      averageGPA,
      gradeDistribution,
      assessmentAverages,
      topPerformers,
      atRiskStudents,
    };
  }

  async getStudentPerformanceDetail(studentId: string, classId: string, teacherId: string): Promise<StudentPerformance> {
    await this.validateTeacherAccess(classId, teacherId);
    return this.calculateStudentPerformance(studentId, classId);
  }

  async getTeacherGradeOverview(teacherId: string): Promise<TeacherGradeOverview> {
    const [classes, assessments] = await Promise.all([
      this.classRepository.findByTeacherId(teacherId),
      this.assessmentRepository.findByTeacherId(teacherId),
    ]);

    // Count total students across all classes
    let totalStudents = 0;
    for (const classEntity of classes) {
      const enrollmentResult = await this.enrollmentRepository.findByClassId(classEntity.id);
      const enrollments = Array.isArray(enrollmentResult)
        ? enrollmentResult
        : (enrollmentResult as any)?.enrollments || [];
      totalStudents += enrollments.length;
    }

    // Count pending grades (assessments without grades for all students)
    let pendingGrades = 0;
    for (const assessment of assessments) {
      const grades = await this.gradeRepository.findByAssessmentId(assessment.id);
      const enrollmentResult = await this.enrollmentRepository.findByClassId(assessment.classId);
      const enrollments = Array.isArray(enrollmentResult)
        ? enrollmentResult
        : (enrollmentResult as any)?.enrollments || [];
      pendingGrades += Math.max(0, enrollments.length - grades.length);
    }

    // Get upcoming deadlines
    const upcomingDeadlines = await Promise.all(
      assessments
        .filter(assessment =>
          assessment.submissionDeadline &&
          assessment.submissionDeadline > new Date() &&
          assessment.submissionDeadline <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Next 7 days
        )
        .map(async (assessment) => {
          const grades = await this.gradeRepository.findByAssessmentId(assessment.id);
          const enrollmentResult = await this.enrollmentRepository.findByClassId(assessment.classId);
          const enrollments = Array.isArray(enrollmentResult)
            ? enrollmentResult
            : (enrollmentResult as any)?.enrollments || [];

          return {
            assessmentId: assessment.id,
            title: assessment.title,
            dueDate: assessment.submissionDeadline!,
            pendingSubmissions: Math.max(0, enrollments.length - grades.length),
          };
        })
    );

    // Mock recent activity (in real implementation, this would come from audit logs)
    const recentActivity = [
      {
        action: 'grade_updated',
        description: 'Updated grades for Quiz 1',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      },
      {
        action: 'assessment_created',
        description: 'Created new homework assignment',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
      },
    ];

    return {
      totalClasses: classes.length,
      totalStudents,
      pendingGrades,
      upcomingDeadlines: upcomingDeadlines.slice(0, 5), // Top 5 upcoming
      recentActivity,
    };
  }

  async getGradeTrends(classId: string, teacherId: string, timeframe: 'week' | 'month' | 'semester' = 'month'): Promise<{
    averagesByWeek: { week: string; average: number }[];
    improvingStudents: string[];
    decliningStudents: string[];
  }> {
    await this.validateTeacherAccess(classId, teacherId);

    // Get all grades for the class
    const grades = await this.gradeRepository.findByClassId(classId);

    // Calculate timeframe
    const now = new Date();
    let startDate: Date;
    switch (timeframe) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'semester':
        startDate = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000);
        break;
    }

    const recentGrades = grades.filter(grade => grade.gradedDate >= startDate);

    // Group by week
    const weeklyAverages: Record<string, { total: number; count: number }> = {};
    recentGrades.forEach(grade => {
      const weekStart = new Date(grade.gradedDate);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of week
      const weekKey = weekStart.toISOString().split('T')[0];

      if (!weeklyAverages[weekKey]) {
        weeklyAverages[weekKey] = { total: 0, count: 0 };
      }
      weeklyAverages[weekKey].total += grade.percentage;
      weeklyAverages[weekKey].count += 1;
    });

    const averagesByWeek = Object.entries(weeklyAverages).map(([week, data]) => ({
      week,
      average: data.count > 0 ? data.total / data.count : 0,
    }));

    // Analyze student trends (simplified)
    const studentTrends = new Map<string, number[]>();
    recentGrades.forEach(grade => {
      if (!studentTrends.has(grade.studentId)) {
        studentTrends.set(grade.studentId, []);
      }
      studentTrends.get(grade.studentId)!.push(grade.percentage);
    });

    const improvingStudents: string[] = [];
    const decliningStudents: string[] = [];

    studentTrends.forEach((scores, studentId) => {
      if (scores.length >= 3) {
        const recent = scores.slice(-3);
        const trend = recent[2] - recent[0]; // Compare latest to 3rd most recent
        if (trend > 10) improvingStudents.push(studentId);
        if (trend < -10) decliningStudents.push(studentId);
      }
    });

    return {
      averagesByWeek,
      improvingStudents,
      decliningStudents,
    };
  }

  private async calculateStudentPerformance(studentId: string, classId: string): Promise<StudentPerformance> {
    const [grades, assessments] = await Promise.all([
      this.gradeRepository.findByStudentAndClass(studentId, classId),
      this.assessmentRepository.findByClassId(classId),
    ]);

    const completedAssignments = grades.length;
    const totalAssignments = assessments.length;
    const averageScore = grades.length > 0
      ? grades.reduce((sum, grade) => sum + grade.percentage, 0) / grades.length
      : 0;

    const currentGPA = this.convertToGPA(averageScore);
    const letterGrade = this.calculateLetterGrade(averageScore);

    // Count missed and late assignments
    const missedAssignments = totalAssignments - completedAssignments;
    const lateSubmissions = grades.filter(grade => grade.isLate).length;

    // Determine if student is at risk
    const isAtRisk = averageScore < 70 || missedAssignments > 2 || lateSubmissions > totalAssignments * 0.3;

    // Calculate trend (simplified - compare first half to second half of grades)
    let recentTrend: 'improving' | 'declining' | 'stable' = 'stable';
    if (grades.length >= 4) {
      const midpoint = Math.floor(grades.length / 2);
      const firstHalf = grades.slice(0, midpoint);
      const secondHalf = grades.slice(midpoint);

      const firstAvg = firstHalf.reduce((sum, g) => sum + g.percentage, 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((sum, g) => sum + g.percentage, 0) / secondHalf.length;

      const diff = secondAvg - firstAvg;
      if (diff > 5) recentTrend = 'improving';
      else if (diff < -5) recentTrend = 'declining';
    }

    return {
      studentId,
      studentName: `Student ${studentId}`, // In real implementation, fetch from student repository
      currentGPA,
      totalAssignments,
      completedAssignments,
      averageScore,
      letterGrade,
      isAtRisk,
      recentTrend,
      missedAssignments,
      lateSubmissions,
    };
  }

  private convertToGPA(percentage: number): number {
    if (percentage >= 90) return 4.0;
    if (percentage >= 80) return 3.0;
    if (percentage >= 70) return 2.0;
    if (percentage >= 60) return 1.0;
    return 0.0;
  }

  private calculateLetterGrade(percentage: number): string {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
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