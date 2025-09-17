import { Attendance } from '@domain/entities/education/Attendance';

export interface IAttendanceRepository {
  create(attendance: Partial<Attendance>): Promise<Attendance>;
  findById(id: string): Promise<Attendance | null>;
  findByStudentId(studentId: string): Promise<Attendance[]>;
  findByClassId(classId: string): Promise<Attendance[]>;
  findByStudentAndClass(studentId: string, classId: string): Promise<Attendance[]>;
  findBySessionDate(classId: string, sessionDate: Date): Promise<Attendance[]>;
  findAll(filters?: {
    studentId?: string;
    classId?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ attendances: Attendance[]; total: number }>;
  update(id: string, attendance: Partial<Attendance>): Promise<Attendance>;
  delete(id: string): Promise<void>;
  getAttendanceStats(studentId: string, classId?: string): Promise<{
    total: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    attendanceRate: number;
  }>;
}