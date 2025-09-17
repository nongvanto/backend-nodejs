import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { Course } from '@domain/entities/education/Course';

export interface FeeCalculation {
  coursePrice: number;
  discountPercentage: number;
  discountAmount: number;
  finalAmount: number;
  totalPaid: number;
  remainingAmount: number;
  paymentStatus: 'pending' | 'partial' | 'completed' | 'overdue';
}

export interface PaymentUpdate {
  amountPaid: number;
  paymentStatus?: 'pending' | 'partial' | 'completed' | 'overdue';
}

@Injectable()
export class FinancialService {
  constructor(
    @Inject('IEnrollmentRepository')
    private readonly enrollmentRepository: IEnrollmentRepository,
    @Inject('ICourseRepository')
    private readonly courseRepository: ICourseRepository,
  ) {}

  async calculateFees(enrollmentId: string): Promise<FeeCalculation> {
    const enrollment = await this.enrollmentRepository.findById(enrollmentId);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    const course = await this.courseRepository.findById(enrollment.classId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const coursePrice = course.basePrice;
    const discountPercentage = enrollment.discountPercentage || 0;
    const discountAmount = (coursePrice * discountPercentage) / 100;
    const finalAmount = coursePrice - discountAmount;
    const totalPaid = enrollment.totalPaid || 0;
    const remainingAmount = finalAmount - totalPaid;

    let paymentStatus: 'pending' | 'partial' | 'completed' | 'overdue' = 'pending';
    if (totalPaid >= finalAmount) {
      paymentStatus = 'completed';
    } else if (totalPaid > 0) {
      paymentStatus = 'partial';
    }

    return {
      coursePrice,
      discountPercentage,
      discountAmount,
      finalAmount,
      totalPaid,
      remainingAmount,
      paymentStatus,
    };
  }

  async updatePayment(enrollmentId: string, paymentData: PaymentUpdate): Promise<Enrollment> {
    const enrollment = await this.enrollmentRepository.findById(enrollmentId);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    if (paymentData.amountPaid < 0) {
      throw new BadRequestException('Payment amount cannot be negative');
    }

    const feeCalculation = await this.calculateFees(enrollmentId);
    const newTotalPaid = enrollment.totalPaid + paymentData.amountPaid;

    if (newTotalPaid > feeCalculation.finalAmount) {
      throw new BadRequestException('Total paid amount cannot exceed final amount');
    }

    let paymentStatus = paymentData.paymentStatus;
    if (!paymentStatus) {
      if (newTotalPaid >= feeCalculation.finalAmount) {
        paymentStatus = 'completed';
      } else if (newTotalPaid > 0) {
        paymentStatus = 'partial';
      } else {
        paymentStatus = 'pending';
      }
    }

    const updatedEnrollment = {
      ...enrollment,
      totalPaid: newTotalPaid,
      paymentStatus,
      updatedAt: new Date(),
    };

    return await this.enrollmentRepository.update(enrollmentId, updatedEnrollment);
  }

  async getOverdueEnrollments(daysOverdue: number = 30): Promise<Enrollment[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOverdue);

    const allEnrollments = await this.enrollmentRepository.findAll({
      status: 'enrolled',
      paymentStatus: ['pending', 'partial']
    });

    const overdueEnrollments = allEnrollments.enrollments.filter(enrollment => {
      return enrollment.enrollmentDate <= cutoffDate &&
             (enrollment.paymentStatus === 'pending' || enrollment.paymentStatus === 'partial');
    });

    return overdueEnrollments;
  }

  async markAsOverdue(enrollmentIds: string[]): Promise<Enrollment[]> {
    const results: Enrollment[] = [];

    for (const enrollmentId of enrollmentIds) {
      const enrollment = await this.enrollmentRepository.findById(enrollmentId);
      if (enrollment && enrollment.paymentStatus !== 'completed') {
        const updatedEnrollment = await this.enrollmentRepository.update(enrollmentId, {
          ...enrollment,
          paymentStatus: 'overdue',
          updatedAt: new Date(),
        });
        results.push(updatedEnrollment);
      }
    }

    return results;
  }

  async getFinancialSummary(startDate?: Date, endDate?: Date): Promise<{
    totalRevenue: number;
    totalPaid: number;
    totalPending: number;
    totalOverdue: number;
    enrollmentCount: number;
    completedPayments: number;
    pendingPayments: number;
    overduePayments: number;
  }> {
    const filters: any = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const { enrollments } = await this.enrollmentRepository.findAll(filters);

    let totalRevenue = 0;
    let totalPaid = 0;
    let totalPending = 0;
    let totalOverdue = 0;
    let completedPayments = 0;
    let pendingPayments = 0;
    let overduePayments = 0;

    for (const enrollment of enrollments) {
      const feeCalculation = await this.calculateFees(enrollment.id);

      totalRevenue += feeCalculation.finalAmount;
      totalPaid += enrollment.totalPaid;

      switch (enrollment.paymentStatus) {
        case 'completed':
          completedPayments++;
          break;
        case 'pending':
          pendingPayments++;
          totalPending += feeCalculation.remainingAmount;
          break;
        case 'partial':
          pendingPayments++;
          totalPending += feeCalculation.remainingAmount;
          break;
        case 'overdue':
          overduePayments++;
          totalOverdue += feeCalculation.remainingAmount;
          break;
      }
    }

    return {
      totalRevenue,
      totalPaid,
      totalPending,
      totalOverdue,
      enrollmentCount: enrollments.length,
      completedPayments,
      pendingPayments,
      overduePayments,
    };
  }
}