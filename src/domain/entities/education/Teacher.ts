import { Role } from '@domain/entities/enums/role.enum';

export class Teacher {
  readonly id: string;
  readonly authId: string; // Links to existing AuthUser
  teacherCode: string;
  specializations: string[];
  qualifications: string[];
  experience?: number; // years of experience
  bio?: string;
  hourlyRate?: number;
  isActive: boolean;
  hireDate: Date;
  createdAt?: Date;
  updatedAt?: Date;
}