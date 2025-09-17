import { Injectable, Inject } from '@nestjs/common';
import { Model } from 'mongoose';
import { Class } from '@domain/entities/education/Class';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { ClassDocument } from '@infrastructure/models/class.model';
import { CLASS_MODEL_PROVIDER } from '@constants';

@Injectable()
export class ClassRepository implements IClassRepository {
  constructor(
    @Inject(CLASS_MODEL_PROVIDER) private classModel: Model<ClassDocument>,
  ) {}

  async create(classEntity: Partial<Class>): Promise<Class> {
    const createdClass = new this.classModel(classEntity);
    const savedClass = await createdClass.save();
    return this.toEntity(savedClass);
  }

  async findById(id: string): Promise<Class | null> {
    const classEntity = await this.classModel.findOne({ id }).lean().exec();
    return classEntity ? this.toEntity(classEntity) : null;
  }

  async findByClassCode(classCode: string): Promise<Class | null> {
    const classEntity = await this.classModel.findOne({ classCode }).lean().exec();
    return classEntity ? this.toEntity(classEntity) : null;
  }

  async findAll(filters?: {
    courseId?: string;
    teacherId?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ classes: Class[]; total: number }> {
    const { courseId, teacherId, status, startDate, endDate, page = 1, limit = 10 } = filters || {};

    const query: any = {};

    if (courseId) {
      query.courseId = courseId;
    }

    if (teacherId) {
      query.teacherId = teacherId;
    }

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.startDate = {};
      if (startDate) {
        query.startDate.$gte = startDate;
      }
      if (endDate) {
        query.startDate.$lte = endDate;
      }
    }

    const skip = (page - 1) * limit;

    const [classes, total] = await Promise.all([
      this.classModel
        .find(query)
        .sort({ startDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.classModel.countDocuments(query).exec(),
    ]);

    return {
      classes: classes.map(classEntity => this.toEntity(classEntity)),
      total,
    };
  }

  async update(id: string, classEntity: Partial<Class>): Promise<Class> {
    const updatedClass = await this.classModel
      .findOneAndUpdate({ id }, classEntity, { new: true })
      .exec();

    if (!updatedClass) {
      throw new Error('Class not found');
    }

    return this.toEntity(updatedClass);
  }

  async delete(id: string): Promise<void> {
    const result = await this.classModel.deleteOne({ id }).exec();
    if (result.deletedCount === 0) {
      throw new Error('Class not found');
    }
  }

  async findByTeacherId(teacherId: string): Promise<Class[]> {
    const classes = await this.classModel
      .find({ teacherId })
      .sort({ startDate: -1 })
      .exec();

    return classes.map(classEntity => this.toEntity(classEntity));
  }

  async findActiveclasses(): Promise<Class[]> {
    const classes = await this.classModel
      .find({ status: 'active' })
      .sort({ startDate: 1 })
      .exec();

    return classes.map(classEntity => this.toEntity(classEntity));
  }

  private toEntity(doc: ClassDocument): Class {
    return {
      id: doc.id,
      classCode: doc.classCode,
      courseId: doc.courseId,
      teacherId: doc.teacherId,
      name: doc.name,
      schedule: doc.schedule,
      startDate: doc.startDate,
      endDate: doc.endDate,
      maxStudents: doc.maxStudents,
      currentStudents: doc.currentStudents,
      room: doc.room,
      status: doc.status,
      notes: doc.notes,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}