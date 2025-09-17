export class Student {
  readonly id: string;
  studentCode: string;
  name: string;
  lastname: string;
  email?: string;
  phone?: string;
  dateOfBirth?: Date;
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  enrollmentDate: Date;
  status: 'active' | 'inactive' | 'graduated' | 'dropped';
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}