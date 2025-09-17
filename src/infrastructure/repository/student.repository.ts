import { Injectable, Inject } from '@nestjs/common';
import { Model } from 'mongoose';
import { Student } from '@domain/entities/education/Student';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { StudentDocument } from '@infrastructure/models/student.model';
import { STUDENT_MODEL_PROVIDER } from '@constants';

@Injectable()
export class StudentRepository implements IStudentRepository {
  constructor(
    @Inject(STUDENT_MODEL_PROVIDER) private studentModel: Model<StudentDocument>,
  ) {}

  async create(student: Partial<Student>): Promise<Student> {
    const createdStudent = new this.studentModel(student);
    const savedStudent = await createdStudent.save();
    return this.toEntity(savedStudent);
  }

  async findById(id: string): Promise<Student | null> {
    const student = await this.studentModel.findOne({ id }).lean().exec();
    return student ? this.toEntity(student) : null;
  }

  async findByStudentCode(studentCode: string): Promise<Student | null> {
    const student = await this.studentModel.findOne({ studentCode }).lean().exec();
    return student ? this.toEntity(student) : null;
  }

  async findByEmail(email: string): Promise<Student | null> {
    const student = await this.studentModel.findOne({ email }).lean().exec();
    return student ? this.toEntity(student) : null;
  }

  async findAll(filters?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ students: Student[]; total: number }> {
    const { status, search, page = 1, limit = 10 } = filters || {};

    const query: any = {};

    if (status) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { lastname: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentCode: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [students, total] = await Promise.all([
      this.studentModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.studentModel.countDocuments(query).exec(),
    ]);

    return {
      students: students.map(student => this.toEntity(student)),
      total,
    };
  }

  async update(id: string, student: Partial<Student>): Promise<Student> {
    const updatedStudent = await this.studentModel
      .findOneAndUpdate({ id }, student, { new: true })
      .exec();

    if (!updatedStudent) {
      throw new Error('Student not found');
    }

    return this.toEntity(updatedStudent);
  }

  async delete(id: string): Promise<void> {
    const result = await this.studentModel.deleteOne({ id }).exec();
    if (result.deletedCount === 0) {
      throw new Error('Student not found');
    }
  }

  async findByClassId(classId: string): Promise<Student[]> {
    // This would typically involve a join with enrollments collection
    // For now, we'll implement it as a basic query
    // In a real implementation, you might use an aggregation pipeline
    const students = await this.studentModel
      .find({})
      .exec();

    return students.map(student => this.toEntity(student));
  }

  private toEntity(doc: StudentDocument): Student {
    return {
      id: doc.id,
      studentCode: doc.studentCode,
      name: doc.name,
      lastname: doc.lastname,
      email: doc.email,
      phone: doc.phone,
      dateOfBirth: doc.dateOfBirth,
      address: doc.address,
      emergencyContact: doc.emergencyContact,
      emergencyPhone: doc.emergencyPhone,
      enrollmentDate: doc.enrollmentDate,
      status: doc.status,
      notes: doc.notes,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}