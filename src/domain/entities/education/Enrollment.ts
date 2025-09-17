export class Enrollment {
  readonly id: string;
  studentId: string;
  classId: string;
  enrollmentDate: Date;
  status: 'enrolled' | 'completed' | 'dropped' | 'transferred';
  finalGrade?: number;
  completionDate?: Date;
  discountPercentage: number;
  discountReason?: string;
  totalPaid: number;
  paymentStatus: 'pending' | 'partial' | 'completed' | 'overdue';
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}