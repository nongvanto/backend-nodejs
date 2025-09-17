import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class EnrollmentService {
  constructor(
    @Inject('IEnrollmentRepository') private readonly enrollmentRepository: IEnrollmentRepository,
    @Inject('IStudentRepository') private readonly studentRepository: IStudentRepository,
  ) {}

  async enrollStudentInClass(enrollmentData: {
    studentId: string;
    classId: string;
    discountPercentage?: number;
    discountReason?: string;
    notes?: string;
  }): Promise<Enrollment> {
    const { studentId, classId, discountPercentage = 0, discountReason, notes } = enrollmentData;

    // Validate student exists
    const student = await this.studentRepository.findById(studentId);
    if (!student) {
      throw new NotFoundException('Student not found');
    }

    // Check if student is already enrolled in this class
    const existingEnrollment = await this.enrollmentRepository.findByStudentAndClass(studentId, classId);
    if (existingEnrollment) {
      throw new BadRequestException('Student is already enrolled in this class');
    }

    // Validate discount percentage
    if (discountPercentage < 0 || discountPercentage > 100) {
      throw new BadRequestException('Discount percentage must be between 0 and 100');
    }

    // Create enrollment
    const enrollment: Partial<Enrollment> = {
      id: 'enrollment-' + uuidv4(),
      studentId,
      classId,
      enrollmentDate: new Date(),
      status: 'enrolled',
      discountPercentage,
      discountReason,
      totalPaid: 0,
      paymentStatus: 'pending',
      notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return await this.enrollmentRepository.create(enrollment);
  }

  async findEnrollmentById(id: string): Promise<Enrollment | null> {
    return await this.enrollmentRepository.findById(id);
  }

  async findEnrollmentsByStudent(studentId: string): Promise<Enrollment[]> {
    return await this.enrollmentRepository.findByStudentId(studentId);
  }

  async findEnrollmentsByClass(classId: string): Promise<Enrollment[]> {
    return await this.enrollmentRepository.findByClassId(classId);
  }

  async findAllEnrollments(filters?: {
    studentId?: string;
    classId?: string;
    status?: string;
    paymentStatus?: string;
    page?: number;
    limit?: number;
  }): Promise<{ enrollments: Enrollment[]; total: number }> {
    return await this.enrollmentRepository.findAll(filters);
  }

  async updateEnrollment(id: string, updateData: Partial<Enrollment>): Promise<Enrollment> {
    const existingEnrollment = await this.enrollmentRepository.findById(id);
    if (!existingEnrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    // Validate status transitions
    if (updateData.status && updateData.status !== existingEnrollment.status) {
      this.validateStatusTransition(existingEnrollment.status, updateData.status);
    }

    // Validate discount percentage if provided
    if (updateData.discountPercentage !== undefined) {
      if (updateData.discountPercentage < 0 || updateData.discountPercentage > 100) {
        throw new BadRequestException('Discount percentage must be between 0 and 100');
      }
    }

    const updatedData = {
      ...updateData,
      updatedAt: new Date(),
    };

    return await this.enrollmentRepository.update(id, updatedData);
  }

  async dropEnrollment(id: string, reason?: string): Promise<Enrollment> {
    return await this.updateEnrollment(id, {
      status: 'dropped',
      notes: reason ? `Dropped: ${reason}` : 'Dropped',
    });
  }

  async completeEnrollment(id: string, finalGrade?: number): Promise<Enrollment> {
    const updateData: Partial<Enrollment> = {
      status: 'completed',
      completionDate: new Date(),
    };

    if (finalGrade !== undefined) {
      if (finalGrade < 0 || finalGrade > 100) {
        throw new BadRequestException('Final grade must be between 0 and 100');
      }
      updateData.finalGrade = finalGrade;
    }

    return await this.updateEnrollment(id, updateData);
  }

  async updatePayment(id: string, paymentData: {
    amountPaid: number;
    paymentStatus?: 'pending' | 'partial' | 'completed' | 'overdue';
  }): Promise<Enrollment> {
    const { amountPaid, paymentStatus } = paymentData;

    if (amountPaid < 0) {
      throw new BadRequestException('Payment amount cannot be negative');
    }

    const enrollment = await this.enrollmentRepository.findById(id);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    const newTotalPaid = enrollment.totalPaid + amountPaid;

    return await this.updateEnrollment(id, {
      totalPaid: newTotalPaid,
      paymentStatus: paymentStatus || enrollment.paymentStatus,
    });
  }

  async findPendingPayments(): Promise<Enrollment[]> {
    return await this.enrollmentRepository.findPendingPayments();
  }

  async deleteEnrollment(id: string): Promise<void> {
    const existingEnrollment = await this.enrollmentRepository.findById(id);
    if (!existingEnrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    await this.enrollmentRepository.delete(id);
  }

  private validateStatusTransition(currentStatus: string, newStatus: string): void {
    const validTransitions: Record<string, string[]> = {
      'enrolled': ['completed', 'dropped', 'transferred'],
      'completed': [],
      'dropped': ['enrolled'], // Can re-enroll
      'transferred': ['enrolled'],
    };

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(`Cannot change enrollment status from ${currentStatus} to ${newStatus}`);
    }
  }
}