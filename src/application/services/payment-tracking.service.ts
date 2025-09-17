import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { Payment } from '@domain/entities/education/Payment';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { v4 as uuidv4 } from 'uuid';

export interface PaymentRecord {
  id: string;
  paymentNumber: string;
  enrollmentId: string;
  studentId: string;
  studentName: string;
  courseName: string;
  amount: number;
  paymentMethod: string;
  paymentDate: Date;
  status: string;
}

export interface OverdueAlert {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  courseName: string;
  totalAmount: number;
  totalPaid: number;
  remainingAmount: number;
  daysOverdue: number;
  enrollmentDate: Date;
  lastPaymentDate?: Date;
}

export interface PaymentSummary {
  totalPayments: number;
  totalAmount: number;
  pendingPayments: number;
  completedPayments: number;
  overduePayments: number;
  averagePaymentAmount: number;
}

@Injectable()
export class PaymentTrackingService {
  constructor(
    @Inject('IEnrollmentRepository')
    private readonly enrollmentRepository: IEnrollmentRepository,
    @Inject('IStudentRepository')
    private readonly studentRepository: IStudentRepository,
    @Inject('ICourseRepository')
    private readonly courseRepository: ICourseRepository,
  ) {}

  async recordPayment(paymentData: {
    enrollmentId: string;
    amount: number;
    paymentMethod: 'cash' | 'bank_transfer' | 'credit_card' | 'online';
    transactionId?: string;
    notes?: string;
    processedBy?: string;
  }): Promise<{ payment: Payment; updatedEnrollment: Enrollment }> {
    const enrollment = await this.enrollmentRepository.findById(paymentData.enrollmentId);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    if (paymentData.amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than 0');
    }

    const course = await this.courseRepository.findById(enrollment.classId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const discountAmount = (course.basePrice * (enrollment.discountPercentage || 0)) / 100;
    const finalAmount = course.basePrice - discountAmount;
    const newTotalPaid = enrollment.totalPaid + paymentData.amount;

    if (newTotalPaid > finalAmount) {
      throw new BadRequestException('Payment amount exceeds remaining balance');
    }

    const payment: Payment = {
      id: 'payment-' + uuidv4(),
      paymentNumber: this.generatePaymentNumber(),
      enrollmentId: paymentData.enrollmentId,
      studentId: enrollment.studentId,
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
      paymentDate: new Date(),
      status: 'completed',
      transactionId: paymentData.transactionId,
      notes: paymentData.notes,
      processedBy: paymentData.processedBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let paymentStatus: 'pending' | 'partial' | 'completed' | 'overdue';
    if (newTotalPaid >= finalAmount) {
      paymentStatus = 'completed';
    } else if (newTotalPaid > 0) {
      paymentStatus = 'partial';
    } else {
      paymentStatus = 'pending';
    }

    const updatedEnrollment = await this.enrollmentRepository.update(paymentData.enrollmentId, {
      ...enrollment,
      totalPaid: newTotalPaid,
      paymentStatus,
      updatedAt: new Date(),
    });

    return { payment, updatedEnrollment };
  }

  async getOverdueAlerts(daysOverdue: number = 30): Promise<OverdueAlert[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOverdue);

    const { enrollments } = await this.enrollmentRepository.findAll({
      status: 'enrolled',
      paymentStatus: ['pending', 'partial'],
    });

    const overdueAlerts: OverdueAlert[] = [];

    for (const enrollment of enrollments) {
      if (enrollment.enrollmentDate <= cutoffDate) {
        const student = await this.studentRepository.findById(enrollment.studentId);
        const course = await this.courseRepository.findById(enrollment.classId);

        if (student && course) {
          const discountAmount = (course.basePrice * (enrollment.discountPercentage || 0)) / 100;
          const finalAmount = course.basePrice - discountAmount;
          const remainingAmount = finalAmount - enrollment.totalPaid;
          const daysOverdueCalc = Math.floor((new Date().getTime() - enrollment.enrollmentDate.getTime()) / (1000 * 60 * 60 * 24));

          overdueAlerts.push({
            enrollmentId: enrollment.id,
            studentId: student.id,
            studentName: `${student.name} ${student.lastname}`,
            studentEmail: student.email,
            courseName: course.name,
            totalAmount: finalAmount,
            totalPaid: enrollment.totalPaid,
            remainingAmount,
            daysOverdue: daysOverdueCalc,
            enrollmentDate: enrollment.enrollmentDate,
          });
        }
      }
    }

    return overdueAlerts.sort((a, b) => b.daysOverdue - a.daysOverdue);
  }

  async markEnrollmentsOverdue(enrollmentIds: string[]): Promise<Enrollment[]> {
    const updatedEnrollments: Enrollment[] = [];

    for (const enrollmentId of enrollmentIds) {
      const enrollment = await this.enrollmentRepository.findById(enrollmentId);
      if (enrollment && enrollment.paymentStatus !== 'completed') {
        const updated = await this.enrollmentRepository.update(enrollmentId, {
          ...enrollment,
          paymentStatus: 'overdue',
          updatedAt: new Date(),
        });
        updatedEnrollments.push(updated);
      }
    }

    return updatedEnrollments;
  }

  async getPaymentHistory(enrollmentId: string): Promise<PaymentRecord[]> {
    // This would typically fetch from a payments repository
    // For now, returning mock data structure
    return [];
  }

  async getPaymentSummary(startDate?: Date, endDate?: Date): Promise<PaymentSummary> {
    const filters: any = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const { enrollments } = await this.enrollmentRepository.findAll(filters);

    let totalPayments = 0;
    let totalAmount = 0;
    let pendingPayments = 0;
    let completedPayments = 0;
    let overduePayments = 0;

    for (const enrollment of enrollments) {
      totalPayments++;
      totalAmount += enrollment.totalPaid;

      switch (enrollment.paymentStatus) {
        case 'completed':
          completedPayments++;
          break;
        case 'pending':
          pendingPayments++;
          break;
        case 'partial':
          pendingPayments++;
          break;
        case 'overdue':
          overduePayments++;
          break;
      }
    }

    return {
      totalPayments,
      totalAmount,
      pendingPayments,
      completedPayments,
      overduePayments,
      averagePaymentAmount: totalPayments > 0 ? totalAmount / totalPayments : 0,
    };
  }

  async generatePaymentReminders(daysUntilDue: number = 7): Promise<OverdueAlert[]> {
    const reminderDate = new Date();
    reminderDate.setDate(reminderDate.getDate() + daysUntilDue);

    const { enrollments } = await this.enrollmentRepository.findAll({
      status: 'enrolled',
      paymentStatus: ['pending', 'partial'],
    });

    const reminders: OverdueAlert[] = [];

    for (const enrollment of enrollments) {
      const student = await this.studentRepository.findById(enrollment.studentId);
      const course = await this.courseRepository.findById(enrollment.classId);

      if (student && course) {
        const discountAmount = (course.basePrice * (enrollment.discountPercentage || 0)) / 100;
        const finalAmount = course.basePrice - discountAmount;
        const remainingAmount = finalAmount - enrollment.totalPaid;

        if (remainingAmount > 0) {
          reminders.push({
            enrollmentId: enrollment.id,
            studentId: student.id,
            studentName: `${student.name} ${student.lastname}`,
            studentEmail: student.email,
            courseName: course.name,
            totalAmount: finalAmount,
            totalPaid: enrollment.totalPaid,
            remainingAmount,
            daysOverdue: 0,
            enrollmentDate: enrollment.enrollmentDate,
          });
        }
      }
    }

    return reminders;
  }

  private generatePaymentNumber(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const timestamp = now.getTime().toString().slice(-6);

    return `PAY${year}${month}${day}${timestamp}`;
  }
}