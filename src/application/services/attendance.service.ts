import { Injectable, Inject, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { Attendance } from '@domain/entities/education/Attendance';
import { IAttendanceRepository } from '@domain/interfaces/repositories/education/attendance-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { v4 as uuidv4 } from 'uuid';

export interface AttendanceRecord {
  studentId: string;
  studentName: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  arrivalTime?: Date;
  notes?: string;
}

export interface BulkAttendanceDto {
  classId: string;
  sessionDate: Date;
  records: AttendanceRecord[];
}

export interface AttendanceAlert {
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  totalSessions: number;
  attendedSessions: number;
  absentSessions: number;
  lateCount: number;
  attendanceRate: number;
  isAtRisk: boolean;
  consecutiveAbsences: number;
  lastAttendanceDate?: Date;
}

export interface SessionAttendanceInfo {
  sessionDate: Date;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendanceRate: number;
  records: (Attendance & { studentName: string })[];
}

@Injectable()
export class AttendanceService {
  constructor(
    @Inject('IAttendanceRepository') private readonly attendanceRepository: IAttendanceRepository,
    @Inject('IClassRepository') private readonly classRepository: IClassRepository,
    @Inject('IEnrollmentRepository') private readonly enrollmentRepository: IEnrollmentRepository,
    @Inject('IClassSessionRepository') private readonly sessionRepository: IClassSessionRepository,
  ) {}

  async recordAttendance(
    teacherId: string,
    classId: string,
    studentId: string,
    sessionDate: Date,
    status: 'present' | 'absent' | 'late' | 'excused',
    arrivalTime?: Date,
    notes?: string
  ): Promise<Attendance> {
    await this.validateTeacherAccess(classId, teacherId);

    // Check if attendance already recorded for this student on this date
    const existingAttendance = await this.attendanceRepository.findByStudentAndClass(studentId, classId);
    const existing = existingAttendance.find(a =>
      new Date(a.sessionDate).toDateString() === sessionDate.toDateString()
    );
    if (existing) {
      throw new BadRequestException('Attendance already recorded for this student on this date');
    }

    const attendance: Partial<Attendance> = {
      id: uuidv4(),
      studentId,
      classId,
      sessionDate,
      status,
      arrivalTime,
      notes,
      recordedBy: teacherId,
      recordedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return this.attendanceRepository.create(attendance);
  }

  async updateAttendance(
    attendanceId: string,
    teacherId: string,
    status?: 'present' | 'absent' | 'late' | 'excused',
    arrivalTime?: Date,
    notes?: string
  ): Promise<Attendance> {
    const attendance = await this.attendanceRepository.findById(attendanceId);

    if (!attendance) {
      throw new NotFoundException('Attendance record not found');
    }

    await this.validateTeacherAccess(attendance.classId, teacherId);

    return this.attendanceRepository.update(attendanceId, {
      status: status ?? attendance.status,
      arrivalTime,
      notes,
      updatedAt: new Date(),
    });
  }

  async bulkRecordAttendance(teacherId: string, bulkData: BulkAttendanceDto): Promise<Attendance[]> {
    await this.validateTeacherAccess(bulkData.classId, teacherId);

    const createdRecords: Attendance[] = [];

    for (const record of bulkData.records) {
      // Check if attendance already exists
      const existingAttendance = await this.attendanceRepository.findByStudentAndClass(
        record.studentId,
        bulkData.classId
      );
      const existing = existingAttendance.find(a =>
        new Date(a.sessionDate).toDateString() === bulkData.sessionDate.toDateString()
      );

      if (existing) {
        // Update existing record
        const updated = await this.attendanceRepository.update(existing.id, {
          status: record.status,
          arrivalTime: record.arrivalTime,
          notes: record.notes,
          updatedAt: new Date(),
        });
        createdRecords.push(updated);
      } else {
        // Create new record
        const attendance: Partial<Attendance> = {
          id: uuidv4(),
          studentId: record.studentId,
          classId: bulkData.classId,
          sessionDate: bulkData.sessionDate,
          status: record.status,
          arrivalTime: record.arrivalTime,
          notes: record.notes,
          recordedBy: teacherId,
          recordedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const created = await this.attendanceRepository.create(attendance);
        createdRecords.push(created);
      }
    }

    return createdRecords;
  }

  async getSessionAttendance(
    classId: string,
    sessionDate: Date,
    teacherId: string
  ): Promise<SessionAttendanceInfo> {
    await this.validateTeacherAccess(classId, teacherId);

    // Get all enrolled students for the class
    const enrollmentResult = await this.enrollmentRepository.findByClassId(classId);
    const enrollments = Array.isArray(enrollmentResult)
      ? enrollmentResult
      : (enrollmentResult as any)?.enrollments || [];

    // Get attendance records for this session
    const attendanceResult = await this.attendanceRepository.findBySessionDate(classId, sessionDate);
    const attendanceRecords = Array.isArray(attendanceResult)
      ? attendanceResult
      : (attendanceResult as any)?.attendances || [];

    // Create records with student names (simplified - in real implementation, fetch from student repository)
    const recordsWithNames = attendanceRecords.map(record => ({
      ...record,
      studentName: `Student ${record.studentId}`,
    }));

    // Calculate counts
    const totalStudents = enrollments.length;
    const presentCount = attendanceRecords.filter(r => r.status === 'present').length;
    const absentCount = attendanceRecords.filter(r => r.status === 'absent').length;
    const lateCount = attendanceRecords.filter(r => r.status === 'late').length;
    const excusedCount = attendanceRecords.filter(r => r.status === 'excused').length;
    const attendanceRate = totalStudents > 0 ? (presentCount + lateCount) / totalStudents * 100 : 0;

    return {
      sessionDate,
      totalStudents,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      attendanceRate,
      records: recordsWithNames,
    };
  }

  async getStudentAttendanceHistory(
    studentId: string,
    classId: string,
    teacherId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<Attendance[]> {
    await this.validateTeacherAccess(classId, teacherId);

    let attendanceRecords = await this.attendanceRepository.findByStudentAndClass(studentId, classId);

    // Filter by date range if provided
    if (startDate || endDate) {
      attendanceRecords = attendanceRecords.filter(record => {
        const sessionDate = new Date(record.sessionDate);
        if (startDate && sessionDate < startDate) return false;
        if (endDate && sessionDate > endDate) return false;
        return true;
      });
    }

    return attendanceRecords.sort((a, b) =>
      new Date(b.sessionDate).getTime() - new Date(a.sessionDate).getTime()
    );
  }

  async getClassAttendanceReport(
    classId: string,
    teacherId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<AttendanceAlert[]> {
    await this.validateTeacherAccess(classId, teacherId);

    const enrollmentResult = await this.enrollmentRepository.findByClassId(classId);
    const enrollments = Array.isArray(enrollmentResult)
      ? enrollmentResult
      : (enrollmentResult as any)?.enrollments || [];

    const alerts: AttendanceAlert[] = [];

    for (const enrollment of enrollments) {
      const attendanceHistory = await this.getStudentAttendanceHistory(
        enrollment.studentId,
        classId,
        teacherId,
        startDate,
        endDate
      );

      const totalSessions = attendanceHistory.length;
      const attendedSessions = attendanceHistory.filter(
        r => r.status === 'present' || r.status === 'late'
      ).length;
      const absentSessions = attendanceHistory.filter(r => r.status === 'absent').length;
      const lateCount = attendanceHistory.filter(r => r.status === 'late').length;
      const attendanceRate = totalSessions > 0 ? (attendedSessions / totalSessions) * 100 : 100;

      // Calculate consecutive absences
      let consecutiveAbsences = 0;
      for (const record of attendanceHistory) {
        if (record.status === 'absent') {
          consecutiveAbsences++;
        } else {
          break;
        }
      }

      // Find last attendance date
      const lastPresent = attendanceHistory.find(
        r => r.status === 'present' || r.status === 'late'
      );

      // Determine if student is at risk
      const isAtRisk = attendanceRate < 80 || consecutiveAbsences >= 3 || absentSessions > totalSessions * 0.3;

      alerts.push({
        studentId: enrollment.studentId,
        studentName: `Student ${enrollment.studentId}`, // In real implementation, fetch from student repository
        classId,
        className: 'Class Name', // In real implementation, fetch from class
        totalSessions,
        attendedSessions,
        absentSessions,
        lateCount,
        attendanceRate,
        isAtRisk,
        consecutiveAbsences,
        lastAttendanceDate: lastPresent?.sessionDate,
      });
    }

    return alerts.sort((a, b) => a.attendanceRate - b.attendanceRate); // Worst attendance first
  }

  async getAttendanceAlerts(teacherId: string, classIds?: string[]): Promise<AttendanceAlert[]> {
    let classes;
    if (classIds) {
      classes = await Promise.all(
        classIds.map(id => this.classRepository.findById(id))
      );
      classes = classes.filter(Boolean);
    } else {
      classes = await this.classRepository.findByTeacherId(teacherId);
    }

    const allAlerts: AttendanceAlert[] = [];

    for (const classEntity of classes) {
      if (!classEntity) continue;

      const classAlerts = await this.getClassAttendanceReport(classEntity.id, teacherId);
      const atRiskAlerts = classAlerts.filter(alert => alert.isAtRisk);
      allAlerts.push(...atRiskAlerts);
    }

    return allAlerts.sort((a, b) => a.attendanceRate - b.attendanceRate);
  }

  async getTeacherAttendanceOverview(teacherId: string): Promise<{
    totalClasses: number;
    totalStudents: number;
    overallAttendanceRate: number;
    atRiskStudents: number;
    recentAbsences: number;
    alertsToday: AttendanceAlert[];
  }> {
    const classes = await this.classRepository.findByTeacherId(teacherId);

    let totalStudents = 0;
    let totalSessions = 0;
    let totalAttended = 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const allAlerts = await this.getAttendanceAlerts(teacherId);
    const atRiskStudents = allAlerts.filter(alert => alert.isAtRisk).length;

    // Get recent absences (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    let recentAbsences = 0;

    for (const classEntity of classes) {
      const enrollmentResult = await this.enrollmentRepository.findByClassId(classEntity.id);
      const enrollments = Array.isArray(enrollmentResult)
        ? enrollmentResult
        : (enrollmentResult as any)?.enrollments || [];

      totalStudents += enrollments.length;

      // Count recent absences using findAll with date filters
      const recentAttendanceResult = await this.attendanceRepository.findAll({
        classId: classEntity.id,
        startDate: sevenDaysAgo,
        endDate: new Date(),
      });
      const recentAttendance = Array.isArray(recentAttendanceResult)
        ? recentAttendanceResult
        : recentAttendanceResult.attendances || [];
      recentAbsences += recentAttendance.filter(r => r.status === 'absent').length;

      // Calculate overall attendance for this class
      for (const enrollment of enrollments) {
        const studentAttendance = await this.attendanceRepository.findByStudentAndClass(
          enrollment.studentId,
          classEntity.id
        );
        totalSessions += studentAttendance.length;
        totalAttended += studentAttendance.filter(
          r => r.status === 'present' || r.status === 'late'
        ).length;
      }
    }

    const overallAttendanceRate = totalSessions > 0 ? (totalAttended / totalSessions) * 100 : 100;

    // Get today's alerts (students absent today)
    const alertsToday = allAlerts.filter(alert => {
      // In real implementation, check if student was absent specifically today
      return alert.consecutiveAbsences > 0;
    }).slice(0, 5); // Top 5 alerts

    return {
      totalClasses: classes.length,
      totalStudents,
      overallAttendanceRate,
      atRiskStudents,
      recentAbsences,
      alertsToday,
    };
  }

  private async validateTeacherAccess(classId: string, teacherId: string): Promise<void> {
    const classEntity = await this.classRepository.findById(classId);

    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    if (classEntity.teacherId !== teacherId) {
      throw new ForbiddenException('You do not have access to this class');
    }
  }
}