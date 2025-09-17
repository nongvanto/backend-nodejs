export class ClassSession {
  readonly id: string;
  classId: string;
  teacherId: string;
  sessionDate: Date;
  startTime: string; // HH:mm format
  endTime: string; // HH:mm format
  room?: string;
  topic?: string;
  materials?: string[];
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}