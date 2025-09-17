export class Course {
  readonly id: string;
  courseCode: string;
  name: string;
  description?: string;
  courseType: 'TOEIC' | 'IELTS' | 'General English' | 'Business English';
  level: 'Beginner' | 'Elementary' | 'Intermediate' | 'Upper-Intermediate' | 'Advanced';
  duration: number; // total hours
  maxStudents: number;
  basePrice: number;
  materials?: string[];
  objectives?: string[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}