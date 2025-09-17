import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { LoggerService } from '@application/services/logger.service';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { Invoice, InvoiceItem } from '@domain/entities/education/Invoice';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { v4 as uuidv4 } from 'uuid';

export interface InvoiceGenerationData {
  enrollmentId: string;
  dueDate?: Date;
  notes?: string;
}

@Injectable()
export class InvoiceService {
  constructor(
    @Inject('IEnrollmentRepository')
    private readonly enrollmentRepository: IEnrollmentRepository,
    @Inject('ICourseRepository')
    private readonly courseRepository: ICourseRepository,
    @Inject('IStudentRepository')
    private readonly studentRepository: IStudentRepository,
    @Inject('IClassRepository')
    private readonly classRepository: IClassRepository,
    private readonly logger: LoggerService,
  ) {}

  async generateInvoice(data: InvoiceGenerationData): Promise<Invoice> {
    const enrollment = await this.enrollmentRepository.findById(data.enrollmentId);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    const course = await this.courseRepository.findById(enrollment.classId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const student = await this.studentRepository.findById(enrollment.studentId);
    if (!student) {
      throw new NotFoundException('Student not found');
    }

    const classInfo = await this.classRepository.findById(enrollment.classId);
    if (!classInfo) {
      throw new NotFoundException('Class not found');
    }

    const discountPercentage = enrollment.discountPercentage || 0;
    const discountAmount = (course.basePrice * discountPercentage) / 100;
    const finalAmount = course.basePrice - discountAmount;

    const invoiceNumber = this.generateInvoiceNumber();
    const dueDate = data.dueDate || this.calculateDueDate();

    const invoiceItem: InvoiceItem = {
      description: `${course.name} - ${course.courseType} ${course.level}`,
      quantity: 1,
      unitPrice: course.basePrice,
      totalPrice: course.basePrice,
    };

    const invoice: Invoice = {
      id: 'invoice-' + uuidv4(),
      invoiceNumber,
      enrollmentId: enrollment.id,
      studentId: enrollment.studentId,
      classId: enrollment.classId,
      courseId: course.id,
      totalAmount: course.basePrice,
      discountPercentage,
      discountAmount,
      finalAmount,
      issueDate: new Date(),
      dueDate,
      status: 'pending',
      items: [invoiceItem],
      notes: data.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return invoice;
  }

  async generateBulkInvoices(enrollmentIds: string[], dueDate?: Date): Promise<Invoice[]> {
    const invoices: Invoice[] = [];

    for (const enrollmentId of enrollmentIds) {
      try {
        const invoice = await this.generateInvoice({
          enrollmentId,
          dueDate,
        });
        invoices.push(invoice);
      } catch (error) {
        this.logger.error('Failed to generate invoice', {
          module: 'InvoiceService',
          method: 'generateBulkInvoices',
          enrollmentId: enrollmentId,
          error: error.message,
        });
      }
    }

    return invoices;
  }

  async updateInvoiceStatus(invoiceId: string, status: 'pending' | 'paid' | 'overdue' | 'cancelled'): Promise<Invoice> {
    // This would typically involve a repository call
    // For now, we'll return a mock updated invoice
    throw new Error('Invoice repository not implemented yet');
  }

  private generateInvoiceNumber(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const timestamp = now.getTime().toString().slice(-6);

    return `INV${year}${month}${day}${timestamp}`;
  }

  private calculateDueDate(daysFromNow: number = 30): Date {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + daysFromNow);
    return dueDate;
  }

  async getInvoicePreview(enrollmentId: string): Promise<{
    studentName: string;
    courseName: string;
    className: string;
    totalAmount: number;
    discountPercentage: number;
    discountAmount: number;
    finalAmount: number;
    items: InvoiceItem[];
  }> {
    const enrollment = await this.enrollmentRepository.findById(enrollmentId);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    const course = await this.courseRepository.findById(enrollment.classId);
    const student = await this.studentRepository.findById(enrollment.studentId);
    const classInfo = await this.classRepository.findById(enrollment.classId);

    if (!course || !student || !classInfo) {
      throw new NotFoundException('Required data not found');
    }

    const discountPercentage = enrollment.discountPercentage || 0;
    const discountAmount = (course.basePrice * discountPercentage) / 100;
    const finalAmount = course.basePrice - discountAmount;

    const items: InvoiceItem[] = [{
      description: `${course.name} - ${course.courseType} ${course.level}`,
      quantity: 1,
      unitPrice: course.basePrice,
      totalPrice: course.basePrice,
    }];

    return {
      studentName: `${student.name} ${student.lastname}`,
      courseName: course.name,
      className: classInfo.name,
      totalAmount: course.basePrice,
      discountPercentage,
      discountAmount,
      finalAmount,
      items,
    };
  }
}