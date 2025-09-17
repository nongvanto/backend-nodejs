import { Injectable, Inject } from '@nestjs/common';
import { IAttendanceRepository } from '@domain/interfaces/repositories/education/attendance-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { Attendance } from '@domain/entities/education/Attendance';

export interface AttendanceAnalytics {
  overallStats: AttendanceOverallStats;
  classBreakdown: ClassAttendanceBreakdown[];
  problematicStudents: ProblematicStudent[];
  attendanceTrends: AttendanceTrend[];
  monthlyComparison: MonthlyAttendanceComparison[];
}

export interface AttendanceOverallStats {
  totalSessions: number;
  totalAttendanceRecords: number;
  overallAttendanceRate: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  averageClassAttendance: number;
}

export interface ClassAttendanceBreakdown {
  classId: string;
  className: string;
  totalSessions: number;
  totalStudents: number;
  attendanceRate: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  averageStudentsPerSession: number;
  trend: 'improving' | 'declining' | 'stable';
}

export interface ProblematicStudent {
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  totalSessions: number;
  attendedSessions: number;
  attendanceRate: number;
  absentCount: number;
  lateCount: number;
  consecutiveAbsences: number;
  lastAttendanceDate?: Date;
  riskLevel: 'high' | 'medium' | 'low';
  recommendedAction: string;
}

export interface AttendanceTrend {
  date: Date;
  totalSessions: number;
  attendanceRate: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
}

export interface MonthlyAttendanceComparison {
  month: string;
  year: number;
  attendanceRate: number;
  totalSessions: number;
  totalStudents: number;
  changeFromPrevious: number;
}

export interface StudentAttendanceDetails {
  studentId: string;
  studentName: string;
  attendanceRecords: AttendanceRecord[];
  summary: {
    totalSessions: number;
    attendedSessions: number;
    attendanceRate: number;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    excusedCount: number;
  };
}

export interface AttendanceRecord {
  sessionDate: Date;
  status: 'present' | 'absent' | 'late' | 'excused';
  arrivalTime?: Date;
  notes?: string;
  className: string;
}

@Injectable()
export class AttendanceAnalyticsService {
  constructor(
    @Inject('IAttendanceRepository')
    private readonly attendanceRepository: IAttendanceRepository,
    @Inject('IStudentRepository')
    private readonly studentRepository: IStudentRepository,
    @Inject('IClassRepository')
    private readonly classRepository: IClassRepository,
    @Inject('IEnrollmentRepository')
    private readonly enrollmentRepository: IEnrollmentRepository,
  ) {}

  async getAttendanceAnalytics(startDate?: Date, endDate?: Date): Promise<AttendanceAnalytics> {
    const dateFilter = this.createDateFilter(startDate, endDate);

    const [
      overallStats,
      classBreakdown,
      problematicStudents,
      attendanceTrends,
      monthlyComparison,
    ] = await Promise.all([
      this.calculateOverallStats(dateFilter),
      this.calculateClassBreakdown(dateFilter),
      this.identifyProblematicStudents(dateFilter),
      this.calculateAttendanceTrends(dateFilter),
      this.calculateMonthlyComparison(),
    ]);

    return {
      overallStats,
      classBreakdown,
      problematicStudents,
      attendanceTrends,
      monthlyComparison,
    };
  }

  private async calculateOverallStats(dateFilter: any): Promise<AttendanceOverallStats> {
    const attendanceResult = await this.attendanceRepository.findAll(dateFilter);
    const attendanceRecords = attendanceResult.attendances;

    const presentCount = attendanceRecords.filter(a => a.status === 'present').length;
    const absentCount = attendanceRecords.filter(a => a.status === 'absent').length;
    const lateCount = attendanceRecords.filter(a => a.status === 'late').length;
    const excusedCount = attendanceRecords.filter(a => a.status === 'excused').length;

    const totalAttendanceRecords = attendanceRecords.length;
    const attendedCount = presentCount + lateCount; // late still counts as attended
    const overallAttendanceRate = totalAttendanceRecords > 0 ? (attendedCount / totalAttendanceRecords) * 100 : 0;

    // Calculate unique sessions
    const uniqueSessions = new Set(
      attendanceRecords.map(a => `${a.classId}-${a.sessionDate.toISOString().split('T')[0]}`)
    );
    const totalSessions = uniqueSessions.size;

    // Calculate average class attendance
    const sessionAttendance = new Map<string, number>();
    attendanceRecords.forEach(record => {
      const sessionKey = `${record.classId}-${record.sessionDate.toISOString().split('T')[0]}`;
      if (record.status === 'present' || record.status === 'late') {
        sessionAttendance.set(sessionKey, (sessionAttendance.get(sessionKey) || 0) + 1);
      }
    });

    const averageClassAttendance = sessionAttendance.size > 0
      ? Array.from(sessionAttendance.values()).reduce((sum, count) => sum + count, 0) / sessionAttendance.size
      : 0;

    return {
      totalSessions,
      totalAttendanceRecords,
      overallAttendanceRate,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      averageClassAttendance,
    };
  }

  private async calculateClassBreakdown(dateFilter: any): Promise<ClassAttendanceBreakdown[]> {
    const attendanceResult = await this.attendanceRepository.findAll(dateFilter);
    const attendanceRecords = attendanceResult.attendances;
    const classMap = new Map<string, any>();

    // Group attendance by class
    attendanceRecords.forEach(record => {
      if (!classMap.has(record.classId)) {
        classMap.set(record.classId, {
          classId: record.classId,
          records: [],
          sessions: new Set(),
          students: new Set(),
        });
      }

      const classData = classMap.get(record.classId);
      classData.records.push(record);
      classData.sessions.add(record.sessionDate.toISOString().split('T')[0]);
      classData.students.add(record.studentId);
    });

    const breakdown: ClassAttendanceBreakdown[] = [];

    for (const [classId, classData] of classMap) {
      const classInfo = await this.classRepository.findById(classId);
      const className = classInfo?.name || 'Unknown Class';

      const presentCount = classData.records.filter((r: any) => r.status === 'present').length;
      const absentCount = classData.records.filter((r: any) => r.status === 'absent').length;
      const lateCount = classData.records.filter((r: any) => r.status === 'late').length;
      const excusedCount = classData.records.filter((r: any) => r.status === 'excused').length;

      const attendedCount = presentCount + lateCount;
      const totalRecords = classData.records.length;
      const attendanceRate = totalRecords > 0 ? (attendedCount / totalRecords) * 100 : 0;

      const totalSessions = classData.sessions.size;
      const totalStudents = classData.students.size;
      const averageStudentsPerSession = totalSessions > 0 ? totalRecords / totalSessions : 0;

      // Calculate trend (simplified - would need historical data for accurate trend)
      const trend = attendanceRate >= 85 ? 'stable' : attendanceRate >= 70 ? 'declining' : 'declining';

      breakdown.push({
        classId,
        className,
        totalSessions,
        totalStudents,
        attendanceRate,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        averageStudentsPerSession,
        trend,
      });
    }

    return breakdown.sort((a, b) => a.attendanceRate - b.attendanceRate);
  }

  private async identifyProblematicStudents(dateFilter: any): Promise<ProblematicStudent[]> {
    const attendanceResult = await this.attendanceRepository.findAll(dateFilter);
    const attendanceRecords = attendanceResult.attendances;
    const studentMap = new Map<string, any>();

    // Group attendance by student
    attendanceRecords.forEach(record => {
      if (!studentMap.has(record.studentId)) {
        studentMap.set(record.studentId, {
          studentId: record.studentId,
          classId: record.classId,
          records: [],
        });
      }
      studentMap.get(record.studentId).records.push(record);
    });

    const problematicStudents: ProblematicStudent[] = [];

    for (const [studentId, studentData] of studentMap) {
      const student = await this.studentRepository.findById(studentId);
      const classInfo = await this.classRepository.findById(studentData.classId);

      if (!student || !classInfo) continue;

      const records = studentData.records.sort((a: any, b: any) =>
        new Date(a.sessionDate).getTime() - new Date(b.sessionDate).getTime()
      );

      const totalSessions = records.length;
      const attendedSessions = records.filter((r: any) => r.status === 'present' || r.status === 'late').length;
      const absentCount = records.filter((r: any) => r.status === 'absent').length;
      const lateCount = records.filter((r: any) => r.status === 'late').length;
      const attendanceRate = totalSessions > 0 ? (attendedSessions / totalSessions) * 100 : 0;

      // Calculate consecutive absences
      let consecutiveAbsences = 0;
      let maxConsecutiveAbsences = 0;
      for (const record of records.reverse()) {
        if (record.status === 'absent') {
          consecutiveAbsences++;
          maxConsecutiveAbsences = Math.max(maxConsecutiveAbsences, consecutiveAbsences);
        } else {
          consecutiveAbsences = 0;
        }
      }

      // Find last attendance date
      const lastAttendanceRecord = records
        .filter((r: any) => r.status === 'present' || r.status === 'late')
        .pop();
      const lastAttendanceDate = lastAttendanceRecord?.sessionDate;

      // Determine risk level and action
      let riskLevel: 'high' | 'medium' | 'low';
      let recommendedAction: string;

      if (attendanceRate < 50 || maxConsecutiveAbsences >= 5) {
        riskLevel = 'high';
        recommendedAction = 'Immediate intervention required - contact student and parents';
      } else if (attendanceRate < 70 || maxConsecutiveAbsences >= 3) {
        riskLevel = 'medium';
        recommendedAction = 'Monitor closely - consider attendance warning';
      } else if (attendanceRate < 85 || maxConsecutiveAbsences >= 2) {
        riskLevel = 'low';
        recommendedAction = 'Keep monitoring - gentle reminder may help';
      } else {
        continue; // Skip students with good attendance
      }

      problematicStudents.push({
        studentId,
        studentName: `${student.name} ${student.lastname}`,
        classId: studentData.classId,
        className: classInfo.name,
        totalSessions,
        attendedSessions,
        attendanceRate,
        absentCount,
        lateCount,
        consecutiveAbsences: maxConsecutiveAbsences,
        lastAttendanceDate,
        riskLevel,
        recommendedAction,
      });
    }

    return problematicStudents.sort((a, b) => {
      const riskOrder = { high: 3, medium: 2, low: 1 };
      if (riskOrder[a.riskLevel] !== riskOrder[b.riskLevel]) {
        return riskOrder[b.riskLevel] - riskOrder[a.riskLevel];
      }
      return a.attendanceRate - b.attendanceRate;
    });
  }

  private async calculateAttendanceTrends(dateFilter: any): Promise<AttendanceTrend[]> {
    const attendanceResult = await this.attendanceRepository.findAll(dateFilter);
    const attendanceRecords = attendanceResult.attendances;
    const dailyMap = new Map<string, any>();

    attendanceRecords.forEach(record => {
      const dateKey = record.sessionDate.toISOString().split('T')[0];
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, {
          date: new Date(dateKey),
          records: [],
          sessions: new Set(),
        });
      }

      const dayData = dailyMap.get(dateKey);
      dayData.records.push(record);
      dayData.sessions.add(`${record.classId}-${record.sessionDate.toISOString()}`);
    });

    const trends: AttendanceTrend[] = [];

    for (const [dateKey, dayData] of dailyMap) {
      const presentCount = dayData.records.filter((r: any) => r.status === 'present').length;
      const absentCount = dayData.records.filter((r: any) => r.status === 'absent').length;
      const lateCount = dayData.records.filter((r: any) => r.status === 'late').length;
      const attendedCount = presentCount + lateCount;
      const totalRecords = dayData.records.length;
      const attendanceRate = totalRecords > 0 ? (attendedCount / totalRecords) * 100 : 0;

      trends.push({
        date: dayData.date,
        totalSessions: dayData.sessions.size,
        attendanceRate,
        presentCount,
        absentCount,
        lateCount,
      });
    }

    return trends.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  private async calculateMonthlyComparison(): Promise<MonthlyAttendanceComparison[]> {
    // Get last 6 months of data
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 6);

    const attendanceResult = await this.attendanceRepository.findAll({
      startDate,
      endDate,
    });
    const attendanceRecords = attendanceResult.attendances;

    const monthlyMap = new Map<string, any>();

    attendanceRecords.forEach(record => {
      const date = new Date(record.sessionDate);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          month: date.toLocaleString('default', { month: 'long' }),
          year: date.getFullYear(),
          records: [],
          students: new Set(),
          sessions: new Set(),
        });
      }

      const monthData = monthlyMap.get(monthKey);
      monthData.records.push(record);
      monthData.students.add(record.studentId);
      monthData.sessions.add(`${record.classId}-${record.sessionDate.toISOString().split('T')[0]}`);
    });

    const comparison: MonthlyAttendanceComparison[] = [];
    let previousRate = 0;

    for (const [monthKey, monthData] of Array.from(monthlyMap.entries()).sort()) {
      const attendedCount = monthData.records.filter((r: any) =>
        r.status === 'present' || r.status === 'late'
      ).length;
      const totalRecords = monthData.records.length;
      const attendanceRate = totalRecords > 0 ? (attendedCount / totalRecords) * 100 : 0;
      const changeFromPrevious = previousRate > 0 ? attendanceRate - previousRate : 0;

      comparison.push({
        month: monthData.month,
        year: monthData.year,
        attendanceRate,
        totalSessions: monthData.sessions.size,
        totalStudents: monthData.students.size,
        changeFromPrevious,
      });

      previousRate = attendanceRate;
    }

    return comparison;
  }

  async getStudentAttendanceDetails(studentId: string, classId?: string): Promise<StudentAttendanceDetails> {
    const filters: any = { studentId };
    if (classId) filters.classId = classId;

    const attendanceResult = await this.attendanceRepository.findAll(filters);
    const attendanceRecords = attendanceResult.attendances;
    const student = await this.studentRepository.findById(studentId);

    if (!student) {
      throw new Error('Student not found');
    }

    const records: AttendanceRecord[] = [];

    for (const record of attendanceRecords) {
      const classInfo = await this.classRepository.findById(record.classId);
      records.push({
        sessionDate: record.sessionDate,
        status: record.status,
        arrivalTime: record.arrivalTime,
        notes: record.notes,
        className: classInfo?.name || 'Unknown Class',
      });
    }

    const totalSessions = attendanceRecords.length;
    const presentCount = attendanceRecords.filter(r => r.status === 'present').length;
    const absentCount = attendanceRecords.filter(r => r.status === 'absent').length;
    const lateCount = attendanceRecords.filter(r => r.status === 'late').length;
    const excusedCount = attendanceRecords.filter(r => r.status === 'excused').length;
    const attendedSessions = presentCount + lateCount;
    const attendanceRate = totalSessions > 0 ? (attendedSessions / totalSessions) * 100 : 0;

    return {
      studentId,
      studentName: `${student.name} ${student.lastname}`,
      attendanceRecords: records.sort((a, b) => b.sessionDate.getTime() - a.sessionDate.getTime()),
      summary: {
        totalSessions,
        attendedSessions,
        attendanceRate,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
      },
    };
  }

  private createDateFilter(startDate?: Date, endDate?: Date): any {
    const filter: any = {};
    if (startDate) filter.startDate = startDate;
    if (endDate) filter.endDate = endDate;
    return filter;
  }
}