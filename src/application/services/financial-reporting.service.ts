import { Injectable, Inject } from '@nestjs/common';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';

export interface RevenueReport {
  totalRevenue: number;
  totalCollected: number;
  totalPending: number;
  totalOverdue: number;
  collectionRate: number;
  periodStartDate: Date;
  periodEndDate: Date;
  courseBreakdown: CourseRevenueBreakdown[];
  monthlyTrends: MonthlyRevenueTrend[];
}

export interface CourseRevenueBreakdown {
  courseId: string;
  courseName: string;
  courseType: string;
  enrollmentCount: number;
  expectedRevenue: number;
  collectedRevenue: number;
  pendingRevenue: number;
  overdueRevenue: number;
  collectionRate: number;
}

export interface MonthlyRevenueTrend {
  month: string;
  year: number;
  totalRevenue: number;
  collectedRevenue: number;
  enrollmentCount: number;
  averageRevenuePerEnrollment: number;
}

export interface PaymentAnalytics {
  totalPayments: number;
  totalAmount: number;
  averagePaymentAmount: number;
  paymentMethodBreakdown: PaymentMethodBreakdown[];
  paymentStatusDistribution: PaymentStatusDistribution;
  topPayingStudents: TopPayingStudent[];
}

export interface PaymentMethodBreakdown {
  method: string;
  count: number;
  totalAmount: number;
  percentage: number;
}

export interface PaymentStatusDistribution {
  completed: { count: number; percentage: number; amount: number };
  pending: { count: number; percentage: number; amount: number };
  partial: { count: number; percentage: number; amount: number };
  overdue: { count: number; percentage: number; amount: number };
}

export interface TopPayingStudent {
  studentId: string;
  studentName: string;
  totalPaid: number;
  enrollmentCount: number;
  averagePaymentPerEnrollment: number;
}

export interface DiscountAnalytics {
  totalDiscountsGiven: number;
  totalDiscountAmount: number;
  averageDiscountPercentage: number;
  discountReasonBreakdown: DiscountReasonBreakdown[];
  discountImpactOnRevenue: number;
}

export interface DiscountReasonBreakdown {
  reason: string;
  count: number;
  totalAmount: number;
  averagePercentage: number;
}

@Injectable()
export class FinancialReportingService {
  constructor(
    @Inject('IEnrollmentRepository')
    private readonly enrollmentRepository: IEnrollmentRepository,
    @Inject('ICourseRepository')
    private readonly courseRepository: ICourseRepository,
    @Inject('IClassRepository')
    private readonly classRepository: IClassRepository,
    @Inject('IStudentRepository')
    private readonly studentRepository: IStudentRepository,
  ) {}

  async generateRevenueReport(startDate: Date, endDate: Date): Promise<RevenueReport> {
    const { enrollments } = await this.enrollmentRepository.findAll({
      startDate,
      endDate,
    });

    let totalRevenue = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let totalOverdue = 0;

    const courseBreakdownMap = new Map<string, CourseRevenueBreakdown>();
    const monthlyTrendsMap = new Map<string, MonthlyRevenueTrend>();

    for (const enrollment of enrollments) {
      const course = await this.courseRepository.findById(enrollment.classId);
      if (!course) continue;

      const discountAmount = (course.basePrice * (enrollment.discountPercentage || 0)) / 100;
      const finalAmount = course.basePrice - discountAmount;

      totalRevenue += finalAmount;
      totalCollected += enrollment.totalPaid;

      const remainingAmount = finalAmount - enrollment.totalPaid;
      if (enrollment.paymentStatus === 'overdue') {
        totalOverdue += remainingAmount;
      } else if (enrollment.paymentStatus === 'pending' || enrollment.paymentStatus === 'partial') {
        totalPending += remainingAmount;
      }

      // Course breakdown
      const courseKey = course.id;
      if (!courseBreakdownMap.has(courseKey)) {
        courseBreakdownMap.set(courseKey, {
          courseId: course.id,
          courseName: course.name,
          courseType: course.courseType,
          enrollmentCount: 0,
          expectedRevenue: 0,
          collectedRevenue: 0,
          pendingRevenue: 0,
          overdueRevenue: 0,
          collectionRate: 0,
        });
      }

      const courseBreakdown = courseBreakdownMap.get(courseKey)!;
      courseBreakdown.enrollmentCount++;
      courseBreakdown.expectedRevenue += finalAmount;
      courseBreakdown.collectedRevenue += enrollment.totalPaid;

      if (enrollment.paymentStatus === 'overdue') {
        courseBreakdown.overdueRevenue += remainingAmount;
      } else if (enrollment.paymentStatus === 'pending' || enrollment.paymentStatus === 'partial') {
        courseBreakdown.pendingRevenue += remainingAmount;
      }

      // Monthly trends
      const enrollmentMonth = enrollment.enrollmentDate;
      const monthKey = `${enrollmentMonth.getFullYear()}-${enrollmentMonth.getMonth()}`;

      if (!monthlyTrendsMap.has(monthKey)) {
        monthlyTrendsMap.set(monthKey, {
          month: enrollmentMonth.toLocaleString('default', { month: 'long' }),
          year: enrollmentMonth.getFullYear(),
          totalRevenue: 0,
          collectedRevenue: 0,
          enrollmentCount: 0,
          averageRevenuePerEnrollment: 0,
        });
      }

      const monthlyTrend = monthlyTrendsMap.get(monthKey)!;
      monthlyTrend.totalRevenue += finalAmount;
      monthlyTrend.collectedRevenue += enrollment.totalPaid;
      monthlyTrend.enrollmentCount++;
    }

    // Calculate collection rates and averages
    Array.from(courseBreakdownMap.values()).forEach(breakdown => {
      breakdown.collectionRate = breakdown.expectedRevenue > 0
        ? (breakdown.collectedRevenue / breakdown.expectedRevenue) * 100
        : 0;
    });

    Array.from(monthlyTrendsMap.values()).forEach(trend => {
      trend.averageRevenuePerEnrollment = trend.enrollmentCount > 0
        ? trend.totalRevenue / trend.enrollmentCount
        : 0;
    });

    const collectionRate = totalRevenue > 0 ? (totalCollected / totalRevenue) * 100 : 0;

    return {
      totalRevenue,
      totalCollected,
      totalPending,
      totalOverdue,
      collectionRate,
      periodStartDate: startDate,
      periodEndDate: endDate,
      courseBreakdown: Array.from(courseBreakdownMap.values()),
      monthlyTrends: Array.from(monthlyTrendsMap.values()),
    };
  }

  async generatePaymentAnalytics(startDate?: Date, endDate?: Date): Promise<PaymentAnalytics> {
    const filters: any = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const { enrollments } = await this.enrollmentRepository.findAll(filters);

    let totalPayments = 0;
    let totalAmount = 0;
    const statusCounts = { completed: 0, pending: 0, partial: 0, overdue: 0 };
    const statusAmounts = { completed: 0, pending: 0, partial: 0, overdue: 0 };
    const studentPayments = new Map<string, { name: string; amount: number; count: number }>();

    for (const enrollment of enrollments) {
      totalPayments++;
      totalAmount += enrollment.totalPaid;

      statusCounts[enrollment.paymentStatus]++;
      statusAmounts[enrollment.paymentStatus] += enrollment.totalPaid;

      // Track student payments
      if (!studentPayments.has(enrollment.studentId)) {
        const student = await this.studentRepository.findById(enrollment.studentId);
        studentPayments.set(enrollment.studentId, {
          name: student ? `${student.name} ${student.lastname}` : 'Unknown',
          amount: 0,
          count: 0,
        });
      }

      const studentData = studentPayments.get(enrollment.studentId)!;
      studentData.amount += enrollment.totalPaid;
      studentData.count++;
    }

    // Calculate payment status distribution
    const paymentStatusDistribution: PaymentStatusDistribution = {
      completed: {
        count: statusCounts.completed,
        percentage: totalPayments > 0 ? (statusCounts.completed / totalPayments) * 100 : 0,
        amount: statusAmounts.completed,
      },
      pending: {
        count: statusCounts.pending,
        percentage: totalPayments > 0 ? (statusCounts.pending / totalPayments) * 100 : 0,
        amount: statusAmounts.pending,
      },
      partial: {
        count: statusCounts.partial,
        percentage: totalPayments > 0 ? (statusCounts.partial / totalPayments) * 100 : 0,
        amount: statusAmounts.partial,
      },
      overdue: {
        count: statusCounts.overdue,
        percentage: totalPayments > 0 ? (statusCounts.overdue / totalPayments) * 100 : 0,
        amount: statusAmounts.overdue,
      },
    };

    // Top paying students
    const topPayingStudents: TopPayingStudent[] = Array.from(studentPayments.entries())
      .map(([studentId, data]) => ({
        studentId,
        studentName: data.name,
        totalPaid: data.amount,
        enrollmentCount: data.count,
        averagePaymentPerEnrollment: data.count > 0 ? data.amount / data.count : 0,
      }))
      .sort((a, b) => b.totalPaid - a.totalPaid)
      .slice(0, 10);

    return {
      totalPayments,
      totalAmount,
      averagePaymentAmount: totalPayments > 0 ? totalAmount / totalPayments : 0,
      paymentMethodBreakdown: [], // Would be populated from payment records
      paymentStatusDistribution,
      topPayingStudents,
    };
  }

  async generateDiscountAnalytics(startDate?: Date, endDate?: Date): Promise<DiscountAnalytics> {
    const filters: any = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const { enrollments } = await this.enrollmentRepository.findAll(filters);

    let totalDiscountsGiven = 0;
    let totalDiscountAmount = 0;
    let totalDiscountPercentage = 0;
    const discountReasons = new Map<string, { count: number; amount: number; totalPercentage: number }>();

    for (const enrollment of enrollments) {
      if (enrollment.discountPercentage && enrollment.discountPercentage > 0) {
        totalDiscountsGiven++;
        totalDiscountPercentage += enrollment.discountPercentage;

        const course = await this.courseRepository.findById(enrollment.classId);
        if (course) {
          const discountAmount = (course.basePrice * enrollment.discountPercentage) / 100;
          totalDiscountAmount += discountAmount;

          const reason = enrollment.discountReason || 'No reason provided';
          if (!discountReasons.has(reason)) {
            discountReasons.set(reason, { count: 0, amount: 0, totalPercentage: 0 });
          }

          const reasonData = discountReasons.get(reason)!;
          reasonData.count++;
          reasonData.amount += discountAmount;
          reasonData.totalPercentage += enrollment.discountPercentage;
        }
      }
    }

    const discountReasonBreakdown: DiscountReasonBreakdown[] = Array.from(discountReasons.entries())
      .map(([reason, data]) => ({
        reason,
        count: data.count,
        totalAmount: data.amount,
        averagePercentage: data.count > 0 ? data.totalPercentage / data.count : 0,
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);

    return {
      totalDiscountsGiven,
      totalDiscountAmount,
      averageDiscountPercentage: totalDiscountsGiven > 0 ? totalDiscountPercentage / totalDiscountsGiven : 0,
      discountReasonBreakdown,
      discountImpactOnRevenue: totalDiscountAmount,
    };
  }

  async getQuickStats(): Promise<{
    totalActiveEnrollments: number;
    totalRevenue: number;
    totalCollected: number;
    pendingAmount: number;
    overdueAmount: number;
    collectionRate: number;
  }> {
    const { enrollments } = await this.enrollmentRepository.findAll({
      status: 'enrolled',
    });

    let totalRevenue = 0;
    let totalCollected = 0;
    let pendingAmount = 0;
    let overdueAmount = 0;

    for (const enrollment of enrollments) {
      const course = await this.courseRepository.findById(enrollment.classId);
      if (course) {
        const discountAmount = (course.basePrice * (enrollment.discountPercentage || 0)) / 100;
        const finalAmount = course.basePrice - discountAmount;
        const remainingAmount = finalAmount - enrollment.totalPaid;

        totalRevenue += finalAmount;
        totalCollected += enrollment.totalPaid;

        if (enrollment.paymentStatus === 'overdue') {
          overdueAmount += remainingAmount;
        } else if (enrollment.paymentStatus === 'pending' || enrollment.paymentStatus === 'partial') {
          pendingAmount += remainingAmount;
        }
      }
    }

    const collectionRate = totalRevenue > 0 ? (totalCollected / totalRevenue) * 100 : 0;

    return {
      totalActiveEnrollments: enrollments.length,
      totalRevenue,
      totalCollected,
      pendingAmount,
      overdueAmount,
      collectionRate,
    };
  }
}