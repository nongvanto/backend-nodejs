import { Test, TestingModule } from '@nestjs/testing';
import { CourseService } from '@application/services/course.service';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { Course } from '@domain/entities/education/Course';

describe('CourseService', () => {
  let service: CourseService;
  let mockCourseRepository: jest.Mocked<ICourseRepository>;

  const mockCourse: Course = {
    id: 'course-123',
    courseCode: 'TOEI2024001',
    name: 'TOEIC Preparation Course',
    description: 'Comprehensive TOEIC test preparation',
    courseType: 'TOEIC',
    level: 'Intermediate',
    duration: 120,
    maxStudents: 15,
    basePrice: 2000000,
    materials: ['TOEIC Official Guide'],
    objectives: ['Achieve 750+ score'],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByCourseCode: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findActiveCourses: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CourseService,
        {
          provide: 'ICourseRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<CourseService>(CourseService);
    mockCourseRepository = module.get('ICourseRepository');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createCourse', () => {
    it('should create a new course successfully', async () => {
      const courseData = {
        name: 'TOEIC Preparation Course',
        courseType: 'TOEIC' as const,
        level: 'Intermediate' as const,
        duration: 120,
        maxStudents: 15,
        basePrice: 2000000,
      };

      mockCourseRepository.findByCourseCode.mockResolvedValue(null);
      mockCourseRepository.create.mockResolvedValue(mockCourse);

      const result = await service.createCourse(courseData);

      expect(mockCourseRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'TOEIC Preparation Course',
          courseType: 'TOEIC',
          level: 'Intermediate',
          duration: 120,
          maxStudents: 15,
          basePrice: 2000000,
          isActive: true,
        })
      );
      expect(result).toEqual(mockCourse);
    });

    it('should throw error if course code already exists', async () => {
      const courseData = {
        name: 'TOEIC Course',
        courseCode: 'TOEI2024001',
        courseType: 'TOEIC' as const,
        level: 'Intermediate' as const,
        duration: 120,
        maxStudents: 15,
        basePrice: 2000000,
      };

      mockCourseRepository.findByCourseCode.mockResolvedValue(mockCourse);

      await expect(service.createCourse(courseData)).rejects.toThrow('Course code already exists');
    });

    it('should validate required fields', async () => {
      const invalidCourseData = {
        name: '',
        courseType: 'TOEIC' as const,
        level: 'Intermediate' as const,
        duration: 0,
        maxStudents: 15,
        basePrice: 2000000,
      };

      await expect(service.createCourse(invalidCourseData)).rejects.toThrow('Course name is required');
    });

    it('should validate course type', async () => {
      const invalidCourseData = {
        name: 'Test Course',
        courseType: 'INVALID' as any,
        level: 'Intermediate' as const,
        duration: 120,
        maxStudents: 15,
        basePrice: 2000000,
      };

      await expect(service.createCourse(invalidCourseData)).rejects.toThrow('Invalid course type');
    });
  });

  describe('findCourseById', () => {
    it('should return course if found', async () => {
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.findCourseById('course-123');

      expect(mockCourseRepository.findById).toHaveBeenCalledWith('course-123');
      expect(result).toEqual(mockCourse);
    });

    it('should return null if course not found', async () => {
      mockCourseRepository.findById.mockResolvedValue(null);

      const result = await service.findCourseById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('updateCourse', () => {
    it('should update course successfully', async () => {
      const updateData = { name: 'Updated Course Name' };
      const updatedCourse = { ...mockCourse, name: 'Updated Course Name' };

      mockCourseRepository.findById.mockResolvedValue(mockCourse);
      mockCourseRepository.update.mockResolvedValue(updatedCourse);

      const result = await service.updateCourse('course-123', updateData);

      expect(mockCourseRepository.findById).toHaveBeenCalledWith('course-123');
      expect(mockCourseRepository.update).toHaveBeenCalledWith('course-123', expect.objectContaining(updateData));
      expect(result).toEqual(updatedCourse);
    });

    it('should throw error if course not found', async () => {
      mockCourseRepository.findById.mockResolvedValue(null);

      await expect(service.updateCourse('nonexistent', { name: 'Test' })).rejects.toThrow('Course not found');
    });

    it('should validate duration update', async () => {
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      await expect(service.updateCourse('course-123', { duration: -1 })).rejects.toThrow('Duration must be greater than 0');
    });
  });

  describe('deleteCourse', () => {
    it('should delete course successfully', async () => {
      mockCourseRepository.findById.mockResolvedValue(mockCourse);
      mockCourseRepository.delete.mockResolvedValue(undefined);

      await service.deleteCourse('course-123');

      expect(mockCourseRepository.findById).toHaveBeenCalledWith('course-123');
      expect(mockCourseRepository.delete).toHaveBeenCalledWith('course-123');
    });

    it('should throw error if course not found', async () => {
      mockCourseRepository.findById.mockResolvedValue(null);

      await expect(service.deleteCourse('nonexistent')).rejects.toThrow('Course not found');
    });
  });

  describe('findActiveCourses', () => {
    it('should return active courses', async () => {
      const activeCourses = [mockCourse];
      mockCourseRepository.findActiveCourses.mockResolvedValue(activeCourses);

      const result = await service.findActiveCourses();

      expect(mockCourseRepository.findActiveCourses).toHaveBeenCalled();
      expect(result).toEqual(activeCourses);
    });
  });

  describe('activateCourse', () => {
    it('should activate course', async () => {
      const activatedCourse = { ...mockCourse, isActive: true };
      mockCourseRepository.findById.mockResolvedValue(mockCourse);
      mockCourseRepository.update.mockResolvedValue(activatedCourse);

      const result = await service.activateCourse('course-123');

      expect(mockCourseRepository.update).toHaveBeenCalledWith('course-123', expect.objectContaining({ isActive: true }));
      expect(result).toEqual(activatedCourse);
    });
  });
});