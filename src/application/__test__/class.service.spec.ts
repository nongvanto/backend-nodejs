import { Test, TestingModule } from '@nestjs/testing';
import { ClassService } from '@application/services/class.service';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { ClassDomainService } from '@domain/services/education/class-domain.service';
import { Class } from '@domain/entities/education/Class';
import { ClassSession } from '@domain/entities/education/ClassSession';
import { Course } from '@domain/entities/education/Course';

describe('ClassService', () => {
  let service: ClassService;
  let mockClassRepository: jest.Mocked<IClassRepository>;
  let mockSessionRepository: jest.Mocked<IClassSessionRepository>;
  let mockCourseRepository: jest.Mocked<ICourseRepository>;
  let mockClassDomainService: jest.Mocked<ClassDomainService>;

  const mockCourse: Course = {
    id: 'course-123',
    courseCode: 'TOEI2024001',
    name: 'TOEIC Course',
    courseType: 'TOEIC',
    level: 'Intermediate',
    duration: 120,
    maxStudents: 15,
    basePrice: 2000000,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockClass: Class = {
    id: 'class-123',
    classCode: 'TOEI2401',
    courseId: 'course-123',
    teacherId: 'teacher-456',
    name: 'TOEIC Morning Class A',
    schedule: {
      dayOfWeek: [1, 3, 5],
      startTime: '09:00',
      endTime: '11:00',
    },
    startDate: new Date('2024-02-01'),
    endDate: new Date('2024-05-01'),
    maxStudents: 15,
    currentStudents: 0,
    room: 'Room 101',
    status: 'planned',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSession: ClassSession = {
    id: 'session-123',
    classId: 'class-123',
    teacherId: 'teacher-456',
    sessionDate: new Date('2024-02-01'),
    startTime: '09:00',
    endTime: '11:00',
    room: 'Room 101',
    status: 'scheduled',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockClassRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByClassCode: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByTeacherId: jest.fn(),
      findActiveclasses: jest.fn(),
    };

    const mockSessionRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByClassId: jest.fn(),
      findByTeacherId: jest.fn(),
      findByTeacherAndDateRange: jest.fn(),
      findConflictingSessions: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findUpcomingSessions: jest.fn(),
    };

    const mockCourseRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByCourseCode: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findActiveCourses: jest.fn(),
    };

    const mockDomainService = {
      createClassEntity: jest.fn(),
      validateClassCreation: jest.fn(),
      canChangeStatus: jest.fn(),
      calculateCapacity: jest.fn(),
      generateClassId: jest.fn(),
      generateClassCode: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClassService,
        {
          provide: 'IClassRepository',
          useValue: mockClassRepo,
        },
        {
          provide: 'IClassSessionRepository',
          useValue: mockSessionRepo,
        },
        {
          provide: 'ICourseRepository',
          useValue: mockCourseRepo,
        },
        {
          provide: ClassDomainService,
          useValue: mockDomainService,
        },
      ],
    }).compile();

    service = module.get<ClassService>(ClassService);
    mockClassRepository = module.get('IClassRepository');
    mockSessionRepository = module.get('IClassSessionRepository');
    mockCourseRepository = module.get('ICourseRepository');
    mockClassDomainService = module.get(ClassDomainService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createClass', () => {
    it('should create a new class successfully', async () => {
      const classData = {
        courseId: 'course-123',
        teacherId: 'teacher-456',
        name: 'TOEIC Morning Class A',
        schedule: {
          dayOfWeek: [1, 3, 5],
          startTime: '09:00',
          endTime: '11:00',
        },
        startDate: new Date('2024-02-01'),
        endDate: new Date('2024-05-01'),
        maxStudents: 15,
        room: 'Room 101',
      };

      mockCourseRepository.findById.mockResolvedValue(mockCourse);
      mockClassDomainService.createClassEntity.mockReturnValue(mockClass);
      mockClassRepository.create.mockResolvedValue(mockClass);
      mockClassRepository.findAll.mockResolvedValue({ classes: [], total: 0 });

      const result = await service.createClass(classData);

      expect(mockCourseRepository.findById).toHaveBeenCalledWith('course-123');
      expect(mockClassDomainService.createClassEntity).toHaveBeenCalled();
      expect(mockClassRepository.create).toHaveBeenCalled();
      expect(result).toEqual(mockClass);
    });

    it('should throw error if course not found', async () => {
      const classData = {
        courseId: 'nonexistent',
        teacherId: 'teacher-456',
        name: 'Test Class',
        schedule: { dayOfWeek: [1], startTime: '09:00', endTime: '11:00' },
        startDate: new Date(),
        endDate: new Date(),
        maxStudents: 15,
      };

      mockCourseRepository.findById.mockResolvedValue(null);

      await expect(service.createClass(classData)).rejects.toThrow('Course not found');
    });
  });

  describe('createClassSession', () => {
    it('should create a class session successfully', async () => {
      const sessionData = {
        classId: 'class-123',
        teacherId: 'teacher-456',
        sessionDate: new Date('2024-02-01'),
        startTime: '09:00',
        endTime: '11:00',
        room: 'Room 101',
      };

      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockSessionRepository.findConflictingSessions.mockResolvedValue([]);
      mockSessionRepository.create.mockResolvedValue(mockSession);

      const result = await service.createClassSession(sessionData);

      expect(mockClassRepository.findById).toHaveBeenCalledWith('class-123');
      expect(mockSessionRepository.findConflictingSessions).toHaveBeenCalledWith(
        'teacher-456',
        sessionData.sessionDate,
        '09:00',
        '11:00'
      );
      expect(mockSessionRepository.create).toHaveBeenCalled();
      expect(result).toEqual(mockSession);
    });

    it('should throw error if teacher has conflicts', async () => {
      const sessionData = {
        classId: 'class-123',
        teacherId: 'teacher-456',
        sessionDate: new Date('2024-02-01'),
        startTime: '09:00',
        endTime: '11:00',
      };

      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockSessionRepository.findConflictingSessions.mockResolvedValue([mockSession]);

      await expect(service.createClassSession(sessionData)).rejects.toThrow('Teacher has conflicting sessions at this time');
    });
  });

  describe('checkTeacherAvailability', () => {
    it('should return availability status', async () => {
      const teacherId = 'teacher-456';
      const sessionDate = new Date('2024-02-01');
      const startTime = '09:00';
      const endTime = '11:00';

      mockSessionRepository.findConflictingSessions.mockResolvedValue([]);

      const result = await service.checkTeacherAvailability(teacherId, sessionDate, startTime, endTime);

      expect(mockSessionRepository.findConflictingSessions).toHaveBeenCalledWith(
        teacherId,
        sessionDate,
        startTime,
        endTime
      );
      expect(result.available).toBe(true);
      expect(result.conflicts).toEqual([]);
    });

    it('should return conflicts when teacher is not available', async () => {
      const teacherId = 'teacher-456';
      const sessionDate = new Date('2024-02-01');
      const startTime = '09:00';
      const endTime = '11:00';

      mockSessionRepository.findConflictingSessions.mockResolvedValue([mockSession]);

      const result = await service.checkTeacherAvailability(teacherId, sessionDate, startTime, endTime);

      expect(result.available).toBe(false);
      expect(result.conflicts).toEqual([mockSession]);
    });
  });

  describe('getClassCapacity', () => {
    it('should return class capacity information', async () => {
      const capacityInfo = {
        current: 5,
        max: 15,
        available: 10,
        capacityPercentage: 33,
        isFull: false,
      };

      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockClassDomainService.calculateCapacity.mockReturnValue(capacityInfo);

      const result = await service.getClassCapacity('class-123');

      expect(mockClassRepository.findById).toHaveBeenCalledWith('class-123');
      expect(mockClassDomainService.calculateCapacity).toHaveBeenCalledWith(0, 15);
      expect(result).toEqual(capacityInfo);
    });

    it('should throw error if class not found', async () => {
      mockClassRepository.findById.mockResolvedValue(null);

      await expect(service.getClassCapacity('nonexistent')).rejects.toThrow('Class not found');
    });
  });

  describe('updateClassCapacity', () => {
    it('should update class capacity successfully', async () => {
      const updatedClass = { ...mockClass, currentStudents: 5 };

      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockClassRepository.update.mockResolvedValue(updatedClass);

      const result = await service.updateClassCapacity('class-123', 5);

      expect(mockClassRepository.findById).toHaveBeenCalledWith('class-123');
      expect(mockClassRepository.update).toHaveBeenCalledWith('class-123', expect.objectContaining({
        currentStudents: 5,
      }));
      expect(result).toEqual(updatedClass);
    });

    it('should validate capacity limits', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);

      await expect(service.updateClassCapacity('class-123', 20)).rejects.toThrow('Current students cannot exceed maximum capacity');
      await expect(service.updateClassCapacity('class-123', -1)).rejects.toThrow('Current students cannot be negative');
    });
  });
});