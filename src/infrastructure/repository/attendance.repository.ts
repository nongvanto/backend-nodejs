import { Injectable, Inject } from '@nestjs/common';
import { Model } from 'mongoose';
import { Attendance } from '@domain/entities/education/Attendance';
import { IAttendanceRepository } from '@domain/interfaces/repositories/education/attendance-repository.interface';
import { AttendanceDocument } from '@infrastructure/models/attendance.model';
import { ATTENDANCE_MODEL_PROVIDER } from '@constants';

@Injectable()
export class AttendanceRepository implements IAttendanceRepository {
  constructor(
    @Inject(ATTENDANCE_MODEL_PROVIDER) private attendanceModel: Model<AttendanceDocument>,
  ) {}

  async create(attendance: Partial<Attendance>): Promise<Attendance> {
    const createdAttendance = new this.attendanceModel(attendance);
    const savedAttendance = await createdAttendance.save();
    return this.toEntity(savedAttendance);
  }

  async findById(id: string): Promise<Attendance | null> {
    const attendance = await this.attendanceModel.findOne({ id }).lean().exec();
    return attendance ? this.toEntity(attendance) : null;
  }

  async findByStudentId(studentId: string): Promise<Attendance[]> {
    const attendances = await this.attendanceModel
      .find({ studentId })
      .sort({ sessionDate: -1 })
      .lean()
      .exec();
    return attendances.map(attendance => this.toEntity(attendance));
  }

  async findByClassId(classId: string): Promise<Attendance[]> {
    const attendances = await this.attendanceModel
      .find({ classId })
      .sort({ sessionDate: -1 })
      .lean()
      .exec();
    return attendances.map(attendance => this.toEntity(attendance));
  }

  async findByStudentAndClass(studentId: string, classId: string): Promise<Attendance[]> {
    const attendances = await this.attendanceModel
      .find({ studentId, classId })
      .sort({ sessionDate: -1 })
      .lean()
      .exec();
    return attendances.map(attendance => this.toEntity(attendance));
  }

  async findBySessionDate(classId: string, sessionDate: Date): Promise<Attendance[]> {
    const startOfDay = new Date(sessionDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(sessionDate);
    endOfDay.setHours(23, 59, 59, 999);

    const attendances = await this.attendanceModel
      .find({
        classId,
        sessionDate: {
          $gte: startOfDay,
          $lte: endOfDay,
        },
      })
      .lean()
      .exec();
    return attendances.map(attendance => this.toEntity(attendance));
  }

  async findAll(filters?: {
    studentId?: string;
    classId?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ attendances: Attendance[]; total: number }> {
    const { 
      studentId, 
      classId, 
      status, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 10 
    } = filters || {};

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

    if (startDate || endDate) {
      query.sessionDate = {};
      if (startDate) {
        query.sessionDate.$gte = startDate;
      }
      if (endDate) {
        query.sessionDate.$lte = endDate;
      }
    }

    const skip = (page - 1) * limit;

    const [attendances, total] = await Promise.all([
      this.attendanceModel
        .find(query)
        .sort({ sessionDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.attendanceModel.countDocuments(query).exec(),
    ]);

    return {
      attendances: attendances.map(attendance => this.toEntity(attendance)),
      total,
    };
  }

  async update(id: string, attendance: Partial<Attendance>): Promise<Attendance> {
    const updatedAttendance = await this.attendanceModel
      .findOneAndUpdate({ id }, attendance, { new: true })
      .lean()
      .exec();

    if (!updatedAttendance) {
      throw new Error('Attendance not found');
    }

    return this.toEntity(updatedAttendance);
  }

  async delete(id: string): Promise<void> {
    const result = await this.attendanceModel.deleteOne({ id }).exec();
    if (result.deletedCount === 0) {
      throw new Error('Attendance not found');
    }
  }

  async getAttendanceStats(studentId: string, classId?: string): Promise<{
    total: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    attendanceRate: number;
  }> {
    const query: any = { studentId };
    if (classId) {
      query.classId = classId;
    }

    const attendances = await this.attendanceModel.find(query).lean().exec();

    const stats = {
      total: attendances.length,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
      attendanceRate: 0,
    };

    attendances.forEach(attendance => {
      switch (attendance.status) {
        case 'present':
          stats.present++;
          break;
        case 'absent':
          stats.absent++;
          break;
        case 'late':
          stats.late++;
          break;
        case 'excused':
          stats.excused++;
          break;
      }
    });

    // Calculate attendance rate (present + late + excused) / total
    const attendedSessions = stats.present + stats.late + stats.excused;
    stats.attendanceRate = stats.total > 0 ? (attendedSessions / stats.total) * 100 : 0;

    return stats;
  }

  private toEntity(attendanceDoc: any): Attendance {
    return {
      id: attendanceDoc.id,
      studentId: attendanceDoc.studentId,
      classId: attendanceDoc.classId,
      sessionDate: attendanceDoc.sessionDate,
      status: attendanceDoc.status,
      arrivalTime: attendanceDoc.arrivalTime,
      notes: attendanceDoc.notes,
      recordedBy: attendanceDoc.recordedBy,
      recordedAt: attendanceDoc.recordedAt,
      createdAt: attendanceDoc.createdAt,
      updatedAt: attendanceDoc.updatedAt,
    };
  }
}