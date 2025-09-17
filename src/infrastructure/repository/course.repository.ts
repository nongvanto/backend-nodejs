import { Injectable, Inject } from '@nestjs/common';
import { Model } from 'mongoose';
import { Course } from '@domain/entities/education/Course';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { CourseDocument } from '@infrastructure/models/course.model';
import { COURSE_MODEL_PROVIDER } from '@constants';

@Injectable()
export class CourseRepository implements ICourseRepository {
  constructor(
    @Inject(COURSE_MODEL_PROVIDER) private courseModel: Model<CourseDocument>,
  ) {}

  async create(course: Partial<Course>): Promise<Course> {
    const createdCourse = new this.courseModel(course);
    const savedCourse = await createdCourse.save();
    return this.toEntity(savedCourse);
  }

  async findById(id: string): Promise<Course | null> {
    const course = await this.courseModel.findOne({ id }).exec();
    return course ? this.toEntity(course) : null;
  }

  async findByCourseCode(courseCode: string): Promise<Course | null> {
    const course = await this.courseModel.findOne({ courseCode }).exec();
    return course ? this.toEntity(course) : null;
  }

  async findAll(filters?: {
    courseType?: string;
    level?: string;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ courses: Course[]; total: number }> {
    const { courseType, level, isActive, search, page = 1, limit = 10 } = filters || {};

    const query: any = {};

    if (courseType) {
      query.courseType = courseType;
    }

    if (level) {
      query.level = level;
    }

    if (isActive !== undefined) {
      query.isActive = isActive;
    }

    if (search) {
      query.$text = { $search: search };
    }

    const skip = (page - 1) * limit;

    const [courses, total] = await Promise.all([
      this.courseModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.courseModel.countDocuments(query).exec(),
    ]);

    return {
      courses: courses.map(course => this.toEntity(course)),
      total,
    };
  }

  async update(id: string, course: Partial<Course>): Promise<Course> {
    const updatedCourse = await this.courseModel
      .findOneAndUpdate({ id }, course, { new: true })
      .exec();

    if (!updatedCourse) {
      throw new Error('Course not found');
    }

    return this.toEntity(updatedCourse);
  }

  async delete(id: string): Promise<void> {
    const result = await this.courseModel.deleteOne({ id }).exec();
    if (result.deletedCount === 0) {
      throw new Error('Course not found');
    }
  }

  async findActiveCourses(): Promise<Course[]> {
    const courses = await this.courseModel
      .find({ isActive: true })
      .sort({ name: 1 })
      .exec();

    return courses.map(course => this.toEntity(course));
  }

  private toEntity(doc: CourseDocument): Course {
    return {
      id: doc.id,
      courseCode: doc.courseCode,
      name: doc.name,
      description: doc.description,
      courseType: doc.courseType,
      level: doc.level,
      duration: doc.duration,
      maxStudents: doc.maxStudents,
      basePrice: doc.basePrice,
      materials: doc.materials,
      objectives: doc.objectives,
      isActive: doc.isActive,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}