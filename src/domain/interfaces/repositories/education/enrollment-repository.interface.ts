import { Enrollment } from '@domain/entities/education/Enrollment';

export interface IEnrollmentRepository {
  create(enrollment: Partial<Enrollment>): Promise<Enrollment>;
  findById(id: string): Promise<Enrollment | null>;
  findByStudentId(studentId: string): Promise<Enrollment[]>;
  findByClassId(classId: string): Promise<Enrollment[]>;
  findByStudentAndClass(studentId: string, classId: string): Promise<Enrollment | null>;
  findAll(filters?: {
    studentId?: string;
    classId?: string;
    status?: string;
    paymentStatus?: string | string[];
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ enrollments: Enrollment[]; total: number }>;
  update(id: string, enrollment: Partial<Enrollment>): Promise<Enrollment>;
  delete(id: string): Promise<void>;
  findPendingPayments(): Promise<Enrollment[]>;
}