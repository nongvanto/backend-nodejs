import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { TeacherClassService } from '../services/teacher-class.service';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { IClassMaterialRepository } from '@domain/interfaces/repositories/education/class-material-repository.interface';
import { IClassNoteRepository } from '@domain/interfaces/repositories/education/class-note-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { Class } from '@domain/entities/education/Class';
import { ClassSession } from '@domain/entities/education/ClassSession';
import { ClassMaterial } from '@domain/entities/education/ClassMaterial';
import { ClassNote } from '@domain/entities/education/ClassNote';
import { Enrollment } from '@domain/entities/education/Enrollment';

describe('TeacherClassService', () => {
  let service: TeacherClassService;
  let mockClassRepository: jest.Mocked<IClassRepository>;
  let mockSessionRepository: jest.Mocked<IClassSessionRepository>;
  let mockMaterialRepository: jest.Mocked<IClassMaterialRepository>;
  let mockNoteRepository: jest.Mocked<IClassNoteRepository>;
  let mockEnrollmentRepository: jest.Mocked<IEnrollmentRepository>;

  const mockClass: Class = {
    id: 'class1',
    classCode: 'MATH101',
    courseId: 'course1',
    teacherId: 'teacher1',
    name: 'Math 101',
    schedule: {
      dayOfWeek: [1, 3, 5], // Mon, Wed, Fri
      startTime: '09:00',
      endTime: '10:00',
    },
    startDate: new Date('2024-01-15'),
    endDate: new Date('2024-05-15'),
    maxStudents: 30,
    currentStudents: 25,
    room: 'Room A1',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSession: ClassSession = {
    id: 'session1',
    classId: 'class1',
    teacherId: 'teacher1',
    sessionDate: new Date('2024-01-15'),
    startTime: '09:00',
    endTime: '10:00',
    room: 'Room A1',
    topic: 'Introduction',
    status: 'scheduled',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockMaterial: ClassMaterial = {
    id: 'material1',
    classId: 'class1',
    teacherId: 'teacher1',
    title: 'Lesson Plan 1',
    fileName: 'lesson1.pdf',
    originalName: 'Lesson Plan 1.pdf',
    filePath: '/uploads/lesson1.pdf',
    fileSize: 1024,
    mimeType: 'application/pdf',
    uploadDate: new Date(),
    isActive: true,
    category: 'lesson_plan',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockNote: ClassNote = {
    id: 'note1',
    classId: 'class1',
    teacherId: 'teacher1',
    title: 'Class Observation',
    content: 'Students were engaged',
    noteDate: new Date(),
    type: 'lesson_summary',
    isPrivate: true,
    priority: 'medium',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockEnrollment: Enrollment = {
    id: 'enrollment1',
    studentId: 'student1',
    classId: 'class1',
    enrollmentDate: new Date(),
    status: 'enrolled',
    discountPercentage: 0,
    totalPaid: 1000,
    paymentStatus: 'completed',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockClassRepo = {
      findByTeacherId: jest.fn(),
      findById: jest.fn(),
    };

    const mockSessionRepo = {
      findByClassId: jest.fn(),
    };

    const mockMaterialRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByClassAndTeacher: jest.fn(),
      findAll: jest.fn(),
    };

    const mockNoteRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByClassAndTeacher: jest.fn(),
      findAll: jest.fn(),
    };

    const mockEnrollmentRepo = {
      findByClassId: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeacherClassService,
        { provide: 'IClassRepository', useValue: mockClassRepo },
        { provide: 'IClassSessionRepository', useValue: mockSessionRepo },
        { provide: 'IClassMaterialRepository', useValue: mockMaterialRepo },
        { provide: 'IClassNoteRepository', useValue: mockNoteRepo },
        { provide: 'IEnrollmentRepository', useValue: mockEnrollmentRepo },
      ],
    }).compile();

    service = module.get<TeacherClassService>(TeacherClassService);
    mockClassRepository = module.get('IClassRepository');
    mockSessionRepository = module.get('IClassSessionRepository');
    mockMaterialRepository = module.get('IClassMaterialRepository');
    mockNoteRepository = module.get('IClassNoteRepository');
    mockEnrollmentRepository = module.get('IEnrollmentRepository');
  });

  describe('getAssignedClasses', () => {
    it('should return assigned classes with summary info', async () => {
      mockClassRepository.findByTeacherId.mockResolvedValue([mockClass]);
      mockClassRepository.findById.mockResolvedValue(mockClass); // For validateTeacherAccess
      mockSessionRepository.findByClassId.mockResolvedValue([mockSession]);
      mockEnrollmentRepository.findByClassId.mockResolvedValue([mockEnrollment]);
      mockNoteRepository.findByClassAndTeacher.mockResolvedValue([mockNote]);
      mockMaterialRepository.findByClassAndTeacher.mockResolvedValue([mockMaterial]);

      const result = await service.getAssignedClasses('teacher1');

      expect(result).toHaveLength(1);
      expect(result[0].class).toEqual(mockClass);
      expect(result[0].totalStudents).toBe(1);
      expect(result[0].materialsCount).toBe(1);
    });
  });

  describe('getClassDetails', () => {
    it('should return class details for assigned teacher', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);

      const result = await service.getClassDetails('class1', 'teacher1');

      expect(result).toEqual(mockClass);
    });

    it('should throw NotFoundException for non-existent class', async () => {
      mockClassRepository.findById.mockResolvedValue(null);

      await expect(service.getClassDetails('invalid', 'teacher1'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for non-assigned teacher', async () => {
      const otherClass = { ...mockClass, teacherId: 'other-teacher' };
      mockClassRepository.findById.mockResolvedValue(otherClass);
      mockSessionRepository.findByClassId.mockResolvedValue([]);

      await expect(service.getClassDetails('class1', 'teacher1'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('getClassRoster', () => {
    it('should return class roster with student information', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      const enrollmentWithStudent = {
        ...mockEnrollment,
        student: {
          id: 'student1',
          name: 'John',
          lastname: 'Doe',
          email: 'john@example.com',
        },
      };
      mockEnrollmentRepository.findByClassId.mockResolvedValue([enrollmentWithStudent]);

      const result = await service.getClassRoster('class1', 'teacher1');

      expect(result.class).toEqual(mockClass);
      expect(result.students).toHaveLength(1);
      expect(result.totalEnrolled).toBe(1);
      expect(result.activeEnrolled).toBe(0); // No active enrollments in mock
    });
  });

  describe('createClassNote', () => {
    it('should create a new class note', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockNoteRepository.create.mockResolvedValue(mockNote);

      const noteData = {
        classId: 'class1',
        title: 'Test Note',
        content: 'Test content',
        type: 'lesson_summary' as const,
      };

      const result = await service.createClassNote('teacher1', noteData);

      expect(result).toEqual(mockNote);
      expect(mockNoteRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          teacherId: 'teacher1',
          title: 'Test Note',
          content: 'Test content',
        })
      );
    });
  });

  describe('updateClassNote', () => {
    it('should update own class note', async () => {
      mockNoteRepository.findById.mockResolvedValue(mockNote);
      mockNoteRepository.update.mockResolvedValue({ ...mockNote, title: 'Updated Note' });

      const result = await service.updateClassNote('note1', 'teacher1', { title: 'Updated Note' });

      expect(result.title).toBe('Updated Note');
    });

    it('should throw ForbiddenException when updating other teacher note', async () => {
      const otherNote = { ...mockNote, teacherId: 'other-teacher' };
      mockNoteRepository.findById.mockResolvedValue(otherNote);

      await expect(service.updateClassNote('note1', 'teacher1', { title: 'Updated' }))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('deleteClassNote', () => {
    it('should delete own class note', async () => {
      mockNoteRepository.findById.mockResolvedValue(mockNote);
      mockNoteRepository.delete.mockResolvedValue();

      await service.deleteClassNote('note1', 'teacher1');

      expect(mockNoteRepository.delete).toHaveBeenCalledWith('note1');
    });

    it('should throw ForbiddenException when deleting other teacher note', async () => {
      const otherNote = { ...mockNote, teacherId: 'other-teacher' };
      mockNoteRepository.findById.mockResolvedValue(otherNote);

      await expect(service.deleteClassNote('note1', 'teacher1'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('createClassMaterial', () => {
    it('should create a new class material', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockMaterialRepository.create.mockResolvedValue(mockMaterial);

      const materialData = {
        classId: 'class1',
        title: 'Test Material',
        fileName: 'test.pdf',
        originalName: 'Test.pdf',
        filePath: '/uploads/test.pdf',
        fileSize: 1024,
        mimeType: 'application/pdf',
        category: 'lesson_plan' as const,
      };

      const result = await service.createClassMaterial('teacher1', materialData);

      expect(result).toEqual(mockMaterial);
      expect(mockMaterialRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          teacherId: 'teacher1',
          title: 'Test Material',
          category: 'lesson_plan',
        })
      );
    });
  });

  describe('updateClassMaterial', () => {
    it('should update own class material', async () => {
      mockMaterialRepository.findById.mockResolvedValue(mockMaterial);
      mockMaterialRepository.update.mockResolvedValue({
        ...mockMaterial,
        title: 'Updated Material'
      });

      const result = await service.updateClassMaterial('material1', 'teacher1', {
        title: 'Updated Material'
      });

      expect(result.title).toBe('Updated Material');
    });

    it('should throw ForbiddenException when updating other teacher material', async () => {
      const otherMaterial = { ...mockMaterial, teacherId: 'other-teacher' };
      mockMaterialRepository.findById.mockResolvedValue(otherMaterial);

      await expect(service.updateClassMaterial('material1', 'teacher1', { title: 'Updated' }))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('deleteClassMaterial', () => {
    it('should delete own class material', async () => {
      mockMaterialRepository.findById.mockResolvedValue(mockMaterial);
      mockMaterialRepository.delete.mockResolvedValue();

      await service.deleteClassMaterial('material1', 'teacher1');

      expect(mockMaterialRepository.delete).toHaveBeenCalledWith('material1');
    });

    it('should throw ForbiddenException when deleting other teacher material', async () => {
      const otherMaterial = { ...mockMaterial, teacherId: 'other-teacher' };
      mockMaterialRepository.findById.mockResolvedValue(otherMaterial);

      await expect(service.deleteClassMaterial('material1', 'teacher1'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('getClassMaterials', () => {
    it('should return materials for assigned class', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockMaterialRepository.findByClassAndTeacher.mockResolvedValue([mockMaterial]);

      const result = await service.getClassMaterials('class1', 'teacher1');

      expect(result).toEqual([mockMaterial]);
    });
  });

  describe('getClassNotes', () => {
    it('should return notes for assigned class', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockNoteRepository.findByClassAndTeacher.mockResolvedValue([mockNote]);

      const result = await service.getClassNotes('class1', 'teacher1');

      expect(result).toEqual([mockNote]);
    });
  });

  describe('getTeacherMaterials', () => {
    it('should return teacher materials with filters', async () => {
      const expectedResult = { materials: [mockMaterial], total: 1 };
      mockMaterialRepository.findAll.mockResolvedValue(expectedResult);

      const result = await service.getTeacherMaterials('teacher1', {
        category: 'lesson_plan'
      });

      expect(result).toEqual(expectedResult);
      expect(mockMaterialRepository.findAll).toHaveBeenCalledWith({
        teacherId: 'teacher1',
        category: 'lesson_plan',
      });
    });
  });

  describe('getTeacherNotes', () => {
    it('should return teacher notes with filters', async () => {
      const expectedResult = { notes: [mockNote], total: 1 };
      mockNoteRepository.findAll.mockResolvedValue(expectedResult);

      const result = await service.getTeacherNotes('teacher1', {
        type: 'lesson_summary'
      });

      expect(result).toEqual(expectedResult);
      expect(mockNoteRepository.findAll).toHaveBeenCalledWith({
        teacherId: 'teacher1',
        type: 'lesson_summary',
      });
    });
  });
});