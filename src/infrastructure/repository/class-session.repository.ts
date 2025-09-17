import { Injectable, Inject } from '@nestjs/common';
import { Model } from 'mongoose';
import { ClassSession } from '@domain/entities/education/ClassSession';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { ClassSessionDocument } from '@infrastructure/models/class-session.model';
import { CLASS_SESSION_MODEL_PROVIDER } from '@constants';

@Injectable()
export class ClassSessionRepository implements IClassSessionRepository {
  constructor(
    @Inject(CLASS_SESSION_MODEL_PROVIDER) private sessionModel: Model<ClassSessionDocument>,
  ) {}

  async create(session: Partial<ClassSession>): Promise<ClassSession> {
    const createdSession = new this.sessionModel(session);
    const savedSession = await createdSession.save();
    return this.toEntity(savedSession);
  }

  async findById(id: string): Promise<ClassSession | null> {
    const session = await this.sessionModel.findOne({ id }).exec();
    return session ? this.toEntity(session) : null;
  }

  async findByClassId(classId: string): Promise<ClassSession[]> {
    const sessions = await this.sessionModel
      .find({ classId })
      .sort({ sessionDate: 1 })
      .exec();

    return sessions.map(session => this.toEntity(session));
  }

  async findByTeacherId(teacherId: string): Promise<ClassSession[]> {
    const sessions = await this.sessionModel
      .find({ teacherId })
      .sort({ sessionDate: -1 })
      .exec();

    return sessions.map(session => this.toEntity(session));
  }

  async findByTeacherAndDateRange(
    teacherId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<ClassSession[]> {
    const sessions = await this.sessionModel
      .find({
        teacherId,
        sessionDate: {
          $gte: startDate,
          $lte: endDate,
        },
      })
      .sort({ sessionDate: 1 })
      .exec();

    return sessions.map(session => this.toEntity(session));
  }

  async findConflictingSessions(
    teacherId: string,
    sessionDate: Date,
    startTime: string,
    endTime: string,
    excludeSessionId?: string,
  ): Promise<ClassSession[]> {
    // Create date range for the entire day
    const startOfDay = new Date(sessionDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(sessionDate);
    endOfDay.setHours(23, 59, 59, 999);

    const query: any = {
      teacherId,
      sessionDate: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
      status: { $ne: 'cancelled' },
      $or: [
        // Overlap conditions
        {
          startTime: { $lt: endTime },
          endTime: { $gt: startTime },
        },
      ],
    };

    if (excludeSessionId) {
      query.id = { $ne: excludeSessionId };
    }

    const sessions = await this.sessionModel.find(query).exec();
    return sessions.map(session => this.toEntity(session));
  }

  async findAll(filters?: {
    classId?: string;
    teacherId?: string;
    status?: string;
    sessionDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ sessions: ClassSession[]; total: number }> {
    const { classId, teacherId, status, sessionDate, page = 1, limit = 10 } = filters || {};

    const query: any = {};

    if (classId) {
      query.classId = classId;
    }

    if (teacherId) {
      query.teacherId = teacherId;
    }

    if (status) {
      query.status = status;
    }

    if (sessionDate) {
      const startOfDay = new Date(sessionDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(sessionDate);
      endOfDay.setHours(23, 59, 59, 999);

      query.sessionDate = {
        $gte: startOfDay,
        $lte: endOfDay,
      };
    }

    const skip = (page - 1) * limit;

    const [sessions, total] = await Promise.all([
      this.sessionModel
        .find(query)
        .sort({ sessionDate: -1, startTime: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.sessionModel.countDocuments(query).exec(),
    ]);

    return {
      sessions: sessions.map(session => this.toEntity(session)),
      total,
    };
  }

  async update(id: string, session: Partial<ClassSession>): Promise<ClassSession> {
    const updatedSession = await this.sessionModel
      .findOneAndUpdate({ id }, session, { new: true })
      .exec();

    if (!updatedSession) {
      throw new Error('Session not found');
    }

    return this.toEntity(updatedSession);
  }

  async delete(id: string): Promise<void> {
    const result = await this.sessionModel.deleteOne({ id }).exec();
    if (result.deletedCount === 0) {
      throw new Error('Session not found');
    }
  }

  async findUpcomingSessions(teacherId: string, days: number = 7): Promise<ClassSession[]> {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(now.getDate() + days);

    const sessions = await this.sessionModel
      .find({
        teacherId,
        sessionDate: {
          $gte: now,
          $lte: futureDate,
        },
        status: { $in: ['scheduled', 'active'] },
      })
      .sort({ sessionDate: 1, startTime: 1 })
      .exec();

    return sessions.map(session => this.toEntity(session));
  }

  private toEntity(doc: ClassSessionDocument): ClassSession {
    return {
      id: doc.id,
      classId: doc.classId,
      teacherId: doc.teacherId,
      sessionDate: doc.sessionDate,
      startTime: doc.startTime,
      endTime: doc.endTime,
      room: doc.room,
      topic: doc.topic,
      materials: doc.materials,
      status: doc.status,
      notes: doc.notes,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}