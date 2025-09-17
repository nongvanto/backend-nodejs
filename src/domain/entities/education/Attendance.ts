export class Attendance {
  readonly id: string;
  studentId: string;
  classId: string;
  sessionDate: Date;
  status: 'present' | 'absent' | 'late' | 'excused';
  arrivalTime?: Date;
  notes?: string;
  recordedBy: string; // teacherId
  recordedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}