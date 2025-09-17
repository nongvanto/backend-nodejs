import { Course } from '@domain/entities/education/Course';

export interface ICourseRepository {
  create(course: Partial<Course>): Promise<Course>;
  findById(id: string): Promise<Course | null>;
  findByCourseCode(courseCode: string): Promise<Course | null>;
  findAll(filters?: {
    courseType?: string;
    level?: string;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ courses: Course[]; total: number }>;
  update(id: string, course: Partial<Course>): Promise<Course>;
  delete(id: string): Promise<void>;
  findActiveCourses(): Promise<Course[]>;
}