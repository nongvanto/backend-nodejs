import { Injectable, Inject } from '@nestjs/common';
import { Model } from 'mongoose';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { EnrollmentDocument } from '@infrastructure/models/enrollment.model';
import { ENROLLMENT_MODEL_PROVIDER } from '@constants';

@Injectable()
export class EnrollmentRepository implements IEnrollmentRepository {
  constructor(
    @Inject(ENROLLMENT_MODEL_PROVIDER) private enrollmentModel: Model<EnrollmentDocument>,
  ) {}

  async create(enrollment: Partial<Enrollment>): Promise<Enrollment> {
    const createdEnrollment = new this.enrollmentModel(enrollment);
    const savedEnrollment = await createdEnrollment.save();
    return this.toEntity(savedEnrollment);
  }

  async findById(id: string): Promise<Enrollment | null> {
    const enrollment = await this.enrollmentModel.findOne({ id }).lean().exec();
    return enrollment ? this.toEntity(enrollment) : null;
  }

  async findByStudentId(studentId: string): Promise<Enrollment[]> {
    const enrollments = await this.enrollmentModel
      .find({ studentId })
      .sort({ enrollmentDate: -1 })
      .lean()
      .exec();
    return enrollments.map(enrollment => this.toEntity(enrollment));
  }

  async findByClassId(classId: string): Promise<Enrollment[]> {
    const enrollments = await this.enrollmentModel
      .find({ classId })
      .sort({ enrollmentDate: -1 })
      .lean()
      .exec();
    return enrollments.map(enrollment => this.toEntity(enrollment));
  }

  async findByStudentAndClass(studentId: string, classId: string): Promise<Enrollment | null> {
    const enrollment = await this.enrollmentModel
      .findOne({ studentId, classId })
      .lean()
      .exec();
    return enrollment ? this.toEntity(enrollment) : null;
  }

  async findAll(filters?: {
    studentId?: string;
    classId?: string;
    status?: string;
    paymentStatus?: string;
    page?: number;
    limit?: number;
  }): Promise<{ enrollments: Enrollment[]; total: number }> {
    const { studentId, classId, status, paymentStatus, page = 1, limit = 10 } = filters || {};

    const query: any = {};

    if (studentId) {
      query.studentId = studentId;
    }

    if (classId) {
      query.classId = classId;
    }

    if (status) {
      query.status = status;
    }

    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }

    const skip = (page - 1) * limit;

    const [enrollments, total] = await Promise.all([
      this.enrollmentModel
        .find(query)
        .sort({ enrollmentDate: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.enrollmentModel.countDocuments(query).exec(),
    ]);

    return {
      enrollments: enrollments.map(enrollment => this.toEntity(enrollment)),
      total,
    };
  }

  async update(id: string, enrollment: Partial<Enrollment>): Promise<Enrollment> {
    const updatedEnrollment = await this.enrollmentModel
      .findOneAndUpdate({ id }, enrollment, { new: true })
      .exec();

    if (!updatedEnrollment) {
      throw new Error('Enrollment not found');
    }

    return this.toEntity(updatedEnrollment);
  }

  async delete(id: string): Promise<void> {
    const result = await this.enrollmentModel.deleteOne({ id }).exec();
    if (result.deletedCount === 0) {
      throw new Error('Enrollment not found');
    }
  }

  async findPendingPayments(): Promise<Enrollment[]> {
    const enrollments = await this.enrollmentModel
      .find({
        paymentStatus: { $in: ['pending', 'partial', 'overdue'] },
        status: { $in: ['enrolled'] }
      })
      .sort({ enrollmentDate: -1 })
      .exec();
    return enrollments.map(enrollment => this.toEntity(enrollment));
  }

  private toEntity(doc: EnrollmentDocument): Enrollment {
    return {
      id: doc.id,
      studentId: doc.studentId,
      classId: doc.classId,
      enrollmentDate: doc.enrollmentDate,
      status: doc.status,
      finalGrade: doc.finalGrade,
      completionDate: doc.completionDate,
      discountPercentage: doc.discountPercentage,
      discountReason: doc.discountReason,
      totalPaid: doc.totalPaid,
      paymentStatus: doc.paymentStatus,
      notes: doc.notes,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}