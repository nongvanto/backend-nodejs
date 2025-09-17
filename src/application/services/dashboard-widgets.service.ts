import { Injectable, Inject } from '@nestjs/common';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { FinancialReportingService } from '@application/services/financial-reporting.service';

export interface DashboardWidgets {
  totalStudents: number;
  activeStudents: number;
  todaysClasses: TodaysClassInfo[];
  todaysRevenue: number;
  totalRevenue: number;
  overduePayments: number;
  pendingPayments: number;
  alerts: DashboardAlert[];
  quickStats: QuickStats;
}

export interface TodaysClassInfo {
  classId: string;
  className: string;
  teacherName: string;
  startTime: string;
  endTime: string;
  room: string;
  studentCount: number;
  status: 'upcoming' | 'ongoing' | 'completed';
}

export interface DashboardAlert {
  id: string;
  type: 'payment_overdue' | 'low_attendance' | 'class_full' | 'teacher_absent' | 'system';
  priority: 'high' | 'medium' | 'low';
  title: string;
  message: string;
  actionRequired: boolean;
  createdAt: Date;
  relatedId?: string; // studentId, classId, etc.
}

export interface QuickStats {
  totalClasses: number;
  activeClasses: number;
  totalTeachers: number;
  averageClassSize: number;
  monthlyEnrollments: number;
  collectionRate: number;
}

@Injectable()
export class DashboardWidgetsService {
  constructor(
    @Inject('IStudentRepository')
    private readonly studentRepository: IStudentRepository,
    @Inject('IEnrollmentRepository')
    private readonly enrollmentRepository: IEnrollmentRepository,
    @Inject('IClassRepository')
    private readonly classRepository: IClassRepository,
    @Inject('IClassSessionRepository')
    private readonly sessionRepository: IClassSessionRepository,
    private readonly financialReportingService: FinancialReportingService,
  ) {}

  async getDashboardWidgets(): Promise<DashboardWidgets> {
    const [
      studentStats,
      todaysClasses,
      revenueStats,
      paymentStats,
      alerts,
      quickStats,
    ] = await Promise.all([
      this.getStudentStats(),
      this.getTodaysClasses(),
      this.getRevenueStats(),
      this.getPaymentStats(),
      this.generateAlerts(),
      this.getQuickStats(),
    ]);

    return {
      totalStudents: studentStats.total,
      activeStudents: studentStats.active,
      todaysClasses,
      todaysRevenue: revenueStats.today,
      totalRevenue: revenueStats.total,
      overduePayments: paymentStats.overdue,
      pendingPayments: paymentStats.pending,
      alerts,
      quickStats,
    };
  }

  private async getStudentStats(): Promise<{ total: number; active: number }> {
    const { students: allStudents } = await this.studentRepository.findAll();
    const activeStudents = allStudents.filter(student => student.status === 'active');

    return {
      total: allStudents.length,
      active: activeStudents.length,
    };
  }

  private async getTodaysClasses(): Promise<TodaysClassInfo[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get today's sessions
    const sessionsResult = await this.sessionRepository.findAll({
      startDate: today,
      endDate: tomorrow,
    });
    const sessions = sessionsResult.sessions;

    const todaysClasses: TodaysClassInfo[] = [];
    const now = new Date();

    for (const session of sessions) {
      const classInfo = await this.classRepository.findById(session.classId);
      if (!classInfo) continue;

      const sessionStart = new Date(session.sessionDate);
      const [startHour, startMinute] = session.startTime.split(':').map(Number);
      sessionStart.setHours(startHour, startMinute, 0, 0);

      const sessionEnd = new Date(session.sessionDate);
      const [endHour, endMinute] = session.endTime.split(':').map(Number);
      sessionEnd.setHours(endHour, endMinute, 0, 0);

      let status: 'upcoming' | 'ongoing' | 'completed';
      if (now < sessionStart) {
        status = 'upcoming';
      } else if (now >= sessionStart && now <= sessionEnd) {
        status = 'ongoing';
      } else {
        status = 'completed';
      }

      todaysClasses.push({
        classId: classInfo.id,
        className: classInfo.name,
        teacherName: 'Teacher Name', // Would get from teacher service
        startTime: session.startTime,
        endTime: session.endTime,
        room: session.room || classInfo.room || 'TBD',
        studentCount: classInfo.currentStudents,
        status,
      });
    }

    return todaysClasses.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  private async getRevenueStats(): Promise<{ today: number; total: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get today's enrollments (payments)
    const { enrollments: todaysEnrollments } = await this.enrollmentRepository.findAll({
      startDate: today,
      endDate: tomorrow,
    });

    const todaysRevenue = todaysEnrollments.reduce((sum, enrollment) => sum + enrollment.totalPaid, 0);

    // Get total revenue from financial service
    const quickStats = await this.financialReportingService.getQuickStats();

    return {
      today: todaysRevenue,
      total: quickStats.totalCollected,
    };
  }

  private async getPaymentStats(): Promise<{ overdue: number; pending: number }> {
    const { enrollments } = await this.enrollmentRepository.findAll({
      status: 'enrolled',
    });

    const overdueCount = enrollments.filter(e => e.paymentStatus === 'overdue').length;
    const pendingCount = enrollments.filter(e =>
      e.paymentStatus === 'pending' || e.paymentStatus === 'partial'
    ).length;

    return {
      overdue: overdueCount,
      pending: pendingCount,
    };
  }

  private async generateAlerts(): Promise<DashboardAlert[]> {
    const alerts: DashboardAlert[] = [];

    // Check for overdue payments
    const { enrollments } = await this.enrollmentRepository.findAll({
      paymentStatus: 'overdue',
    });

    if (enrollments.length > 0) {
      alerts.push({
        id: 'overdue-payments',
        type: 'payment_overdue',
        priority: 'high',
        title: 'Overdue Payments',
        message: `${enrollments.length} students have overdue payments`,
        actionRequired: true,
        createdAt: new Date(),
      });
    }

    // Check for classes near capacity
    const { classes } = await this.classRepository.findAll({
      status: 'active',
    });

    const nearCapacityClasses = classes.filter(cls => {
      const capacityPercentage = (cls.currentStudents / cls.maxStudents) * 100;
      return capacityPercentage >= 90;
    });

    if (nearCapacityClasses.length > 0) {
      alerts.push({
        id: 'classes-near-capacity',
        type: 'class_full',
        priority: 'medium',
        title: 'Classes Near Capacity',
        message: `${nearCapacityClasses.length} classes are 90%+ full`,
        actionRequired: false,
        createdAt: new Date(),
      });
    }

    // Check for today's classes without sessions
    const today = new Date();
    const todaySessionsResult = await this.sessionRepository.findAll({
      startDate: today,
      endDate: today,
    });

    const classesWithSessions = new Set(todaySessionsResult.sessions.map(s => s.classId));
    const scheduledClasses = classes.filter(cls => {
      const dayOfWeek = today.getDay();
      return cls.schedule.dayOfWeek.includes(dayOfWeek === 0 ? 7 : dayOfWeek); // Convert Sunday from 0 to 7
    });

    const classesWithoutSessions = scheduledClasses.filter(cls => !classesWithSessions.has(cls.id));

    if (classesWithoutSessions.length > 0) {
      alerts.push({
        id: 'missing-sessions',
        type: 'system',
        priority: 'high',
        title: 'Missing Sessions',
        message: `${classesWithoutSessions.length} scheduled classes missing today's sessions`,
        actionRequired: true,
        createdAt: new Date(),
      });
    }

    return alerts.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  private async getQuickStats(): Promise<QuickStats> {
    const [
      allClasses,
      allEnrollments,
      financialStats,
    ] = await Promise.all([
      this.classRepository.findAll(),
      this.enrollmentRepository.findAll(),
      this.financialReportingService.getQuickStats(),
    ]);

    const activeClasses = allClasses.classes.filter(cls => cls.status === 'active');
    const totalStudentCount = activeClasses.reduce((sum, cls) => sum + cls.currentStudents, 0);
    const averageClassSize = activeClasses.length > 0 ? totalStudentCount / activeClasses.length : 0;

    // Monthly enrollments (current month)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyEnrollments = allEnrollments.enrollments.filter(
      enrollment => enrollment.enrollmentDate >= startOfMonth
    ).length;

    return {
      totalClasses: allClasses.classes.length,
      activeClasses: activeClasses.length,
      totalTeachers: 0, // Would get from teacher service
      averageClassSize: Math.round(averageClassSize * 10) / 10,
      monthlyEnrollments,
      collectionRate: financialStats.collectionRate,
    };
  }

  async refreshWidgets(): Promise<DashboardWidgets> {
    // Force refresh of all cached data
    return this.getDashboardWidgets();
  }
}