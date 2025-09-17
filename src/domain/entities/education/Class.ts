export class Class {
  readonly id: string;
  classCode: string;
  courseId: string;
  teacherId: string;
  name: string;
  schedule: {
    dayOfWeek: number[]; // 0-6 (Sunday-Saturday)
    startTime: string; // HH:mm format
    endTime: string; // HH:mm format
  };
  startDate: Date;
  endDate: Date;
  maxStudents: number;
  currentStudents: number;
  room?: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}