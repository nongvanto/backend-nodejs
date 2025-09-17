import { Injectable, Inject } from '@nestjs/common';
import { Course } from '@domain/entities/education/Course';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class CourseService {
  constructor(
    @Inject('ICourseRepository') private readonly courseRepository: ICourseRepository,
  ) {}

  async createCourse(courseData: Partial<Course>): Promise<Course> {
    this.validateCourseCreation(courseData);

    const existingCourse = courseData.courseCode
      ? await this.courseRepository.findByCourseCode(courseData.courseCode)
      : null;

    if (existingCourse) {
      throw new Error('Course code already exists');
    }

    const course: Partial<Course> = {
      id: 'course-' + uuidv4(),
      courseCode: courseData.courseCode || this.generateCourseCode(courseData.courseType!, courseData.level!),
      name: courseData.name!,
      description: courseData.description,
      courseType: courseData.courseType!,
      level: courseData.level!,
      duration: courseData.duration!,
      maxStudents: courseData.maxStudents!,
      basePrice: courseData.basePrice!,
      materials: courseData.materials || [],
      objectives: courseData.objectives || [],
      isActive: courseData.isActive !== false, // Default to true
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return await this.courseRepository.create(course);
  }

  async findCourseById(id: string): Promise<Course | null> {
    return await this.courseRepository.findById(id);
  }

  async findCourseByCode(courseCode: string): Promise<Course | null> {
    return await this.courseRepository.findByCourseCode(courseCode);
  }

  async findAllCourses(filters?: {
    courseType?: string;
    level?: string;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ courses: Course[]; total: number }> {
    return await this.courseRepository.findAll(filters);
  }

  async updateCourse(id: string, updateData: Partial<Course>): Promise<Course> {
    const existingCourse = await this.courseRepository.findById(id);
    if (!existingCourse) {
      throw new Error('Course not found');
    }

    if (updateData.courseCode && updateData.courseCode !== existingCourse.courseCode) {
      const codeExists = await this.courseRepository.findByCourseCode(updateData.courseCode);
      if (codeExists && codeExists.id !== id) {
        throw new Error('Course code already exists');
      }
    }

    // Validate update data if provided
    if (updateData.duration !== undefined && updateData.duration <= 0) {
      throw new Error('Duration must be greater than 0');
    }

    if (updateData.maxStudents !== undefined && updateData.maxStudents <= 0) {
      throw new Error('Max students must be greater than 0');
    }

    if (updateData.basePrice !== undefined && updateData.basePrice < 0) {
      throw new Error('Base price cannot be negative');
    }

    const updatedData = {
      ...updateData,
      updatedAt: new Date(),
    };

    return await this.courseRepository.update(id, updatedData);
  }

  async deleteCourse(id: string): Promise<void> {
    const existingCourse = await this.courseRepository.findById(id);
    if (!existingCourse) {
      throw new Error('Course not found');
    }

    await this.courseRepository.delete(id);
  }

  async findActiveCourses(): Promise<Course[]> {
    return await this.courseRepository.findActiveCourses();
  }

  async activateCourse(id: string): Promise<Course> {
    return await this.updateCourse(id, { isActive: true });
  }

  async deactivateCourse(id: string): Promise<Course> {
    return await this.updateCourse(id, { isActive: false });
  }

  private validateCourseCreation(courseData: Partial<Course>): void {
    if (!courseData.name || courseData.name.trim() === '') {
      throw new Error('Course name is required');
    }

    if (!courseData.courseType) {
      throw new Error('Course type is required');
    }

    const validCourseTypes = ['TOEIC', 'IELTS', 'General English', 'Business English'];
    if (!validCourseTypes.includes(courseData.courseType)) {
      throw new Error('Invalid course type');
    }

    if (!courseData.level) {
      throw new Error('Course level is required');
    }

    const validLevels = ['Beginner', 'Elementary', 'Intermediate', 'Upper-Intermediate', 'Advanced'];
    if (!validLevels.includes(courseData.level)) {
      throw new Error('Invalid course level');
    }

    if (!courseData.duration || courseData.duration <= 0) {
      throw new Error('Duration must be greater than 0');
    }

    if (!courseData.maxStudents || courseData.maxStudents <= 0) {
      throw new Error('Max students must be greater than 0');
    }

    if (courseData.basePrice === undefined || courseData.basePrice < 0) {
      throw new Error('Base price is required and cannot be negative');
    }
  }

  private generateCourseCode(courseType: string, level: string): string {
    const typeMap = {
      'TOEIC': 'TOE',
      'IELTS': 'IEL',
      'General English': 'GEN',
      'Business English': 'BUS',
    };

    const levelMap = {
      'Beginner': 'B',
      'Elementary': 'E',
      'Intermediate': 'I',
      'Upper-Intermediate': 'UI',
      'Advanced': 'A',
    };

    const typeCode = typeMap[courseType] || 'GEN';
    const levelCode = levelMap[level] || 'B';
    const timestamp = Date.now().toString().slice(-4);

    return `${typeCode}${levelCode}${timestamp}`;
  }
}