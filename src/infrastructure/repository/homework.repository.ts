import { Injectable, Inject } from '@nestjs/common';
import { Model } from 'mongoose';
import { Homework } from '@domain/entities/education/Homework';
import { IHomeworkRepository } from '@domain/interfaces/repositories/education/homework-repository.interface';
import { HomeworkDocument } from '@infrastructure/models/homework.model';
import { HOMEWORK_MODEL_PROVIDER } from '@constants';

@Injectable()
export class HomeworkRepository implements IHomeworkRepository {
  constructor(
    @Inject(HOMEWORK_MODEL_PROVIDER) private homeworkModel: Model<HomeworkDocument>,
  ) {}

  async create(homework: Partial<Homework>): Promise<Homework> {
    const createdHomework = new this.homeworkModel(homework);
    const savedHomework = await createdHomework.save();
    return this.toEntity(savedHomework);
  }

  async findById(id: string): Promise<Homework | null> {
    const homework = await this.homeworkModel.findOne({ id }).lean().exec();
    return homework ? this.toEntity(homework) : null;
  }

  async findByClassId(classId: string): Promise<Homework[]> {
    const homeworks = await this.homeworkModel
      .find({ classId, isActive: true })
      .sort({ dueDate: 1 })
      .lean()
      .exec();
    return homeworks.map(homework => this.toEntity(homework));
  }

  async findByTeacherId(teacherId: string): Promise<Homework[]> {
    const homeworks = await this.homeworkModel
      .find({ teacherId, isActive: true })
      .sort({ dueDate: 1 })
      .lean()
      .exec();
    return homeworks.map(homework => this.toEntity(homework));
  }

  async findAll(filters?: {
    classId?: string;
    teacherId?: string;
    type?: string;
    isActive?: boolean;
    dueDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ homeworks: Homework[]; total: number }> {
    const { 
      classId, 
      teacherId, 
      type, 
      isActive = true, 
      dueDate, 
      page = 1, 
      limit = 10 
    } = filters || {};

    const query: any = { isActive };

    if (classId) {
      query.classId = classId;
    }

    if (teacherId) {
      query.teacherId = teacherId;
    }

    if (type) {
      query.type = type;
    }

    if (dueDate) {
      query.dueDate = { $lte: dueDate };
    }

    const skip = (page - 1) * limit;

    const [homeworks, total] = await Promise.all([
      this.homeworkModel
        .find(query)
        .sort({ dueDate: 1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.homeworkModel.countDocuments(query).exec(),
    ]);

    return {
      homeworks: homeworks.map(homework => this.toEntity(homework)),
      total,
    };
  }

  async update(id: string, homework: Partial<Homework>): Promise<Homework> {
    const updatedHomework = await this.homeworkModel
      .findOneAndUpdate({ id }, homework, { new: true })
      .lean()
      .exec();

    if (!updatedHomework) {
      throw new Error('Homework not found');
    }

    return this.toEntity(updatedHomework);
  }

  async delete(id: string): Promise<void> {
    const result = await this.homeworkModel.deleteOne({ id }).exec();
    if (result.deletedCount === 0) {
      throw new Error('Homework not found');
    }
  }

  async findActiveHomeworks(): Promise<Homework[]> {
    const homeworks = await this.homeworkModel
      .find({ isActive: true })
      .sort({ dueDate: 1 })
      .lean()
      .exec();
    return homeworks.map(homework => this.toEntity(homework));
  }

  private toEntity(homeworkDoc: any): Homework {
    return {
      id: homeworkDoc.id,
      classId: homeworkDoc.classId,
      teacherId: homeworkDoc.teacherId,
      title: homeworkDoc.title,
      description: homeworkDoc.description,
      assignedDate: homeworkDoc.assignedDate,
      dueDate: homeworkDoc.dueDate,
      type: homeworkDoc.type,
      attachments: homeworkDoc.attachments,
      instructions: homeworkDoc.instructions,
      maxGrade: homeworkDoc.maxGrade,
      isActive: homeworkDoc.isActive,
      createdAt: homeworkDoc.createdAt,
      updatedAt: homeworkDoc.updatedAt,
    };
  }
}