import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { GradeManagementService } from '../services/grade-management.service';
import { IAssessmentRepository } from '@domain/interfaces/repositories/education/assessment-repository.interface';
import { IGradeRepository } from '@domain/interfaces/repositories/education/grade-repository.interface';
import { IGradeHistoryRepository } from '@domain/interfaces/repositories/education/grade-history-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { Assessment } from '@domain/entities/education/Assessment';
import { Grade } from '@domain/entities/education/Grade';
import { Class } from '@domain/entities/education/Class';

describe('GradeManagementService', () => {
  let service: GradeManagementService;
  let mockAssessmentRepository: jest.Mocked<IAssessmentRepository>;
  let mockGradeRepository: jest.Mocked<IGradeRepository>;
  let mockHistoryRepository: jest.Mocked<IGradeHistoryRepository>;
  let mockClassRepository: jest.Mocked<IClassRepository>;
  let mockEnrollmentRepository: jest.Mocked<IEnrollmentRepository>;

  const mockClass: Class = {
    id: 'class1',
    classCode: 'MATH101',
    courseId: 'course1',
    teacherId: 'teacher1',
    name: 'Math 101',
    schedule: {
      dayOfWeek: [1, 3, 5],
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

  const mockAssessment: Assessment = {
    id: 'assessment1',
    classId: 'class1',
    teacherId: 'teacher1',
    title: 'Midterm Exam',
    type: 'midterm',
    maxScore: 100,
    weight: 30,
    isPublished: true,
    allowLateSubmission: false,
    submissionDeadline: new Date('2024-03-01'),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockGrade: Grade = {
    id: 'grade1',
    studentId: 'student1',
    assessmentId: 'assessment1',
    classId: 'class1',
    teacherId: 'teacher1',
    score: 85,
    maxScore: 100,
    percentage: 85,
    letterGrade: 'B',
    gradedDate: new Date(),
    isLate: false,
    isExcused: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockAssessmentRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByClassAndTeacher: jest.fn(),
      findByTeacherId: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    const mockGradeRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByStudentAndAssessment: jest.fn(),
      findByAssessmentId: jest.fn(),
      findByClassId: jest.fn(),
      findByStudentId: jest.fn(),
      findByStudentAndClass: jest.fn(),
      update: jest.fn(),
    };

    const mockHistoryRepo = {
      create: jest.fn(),
      findByGradeId: jest.fn(),
    };

    const mockClassRepo = {
      findById: jest.fn(),
    };

    const mockEnrollmentRepo = {
      findByClassId: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GradeManagementService,
        { provide: 'IAssessmentRepository', useValue: mockAssessmentRepo },
        { provide: 'IGradeRepository', useValue: mockGradeRepo },
        { provide: 'IGradeHistoryRepository', useValue: mockHistoryRepo },
        { provide: 'IClassRepository', useValue: mockClassRepo },
        { provide: 'IEnrollmentRepository', useValue: mockEnrollmentRepo },
      ],
    }).compile();

    service = module.get<GradeManagementService>(GradeManagementService);
    mockAssessmentRepository = module.get('IAssessmentRepository');
    mockGradeRepository = module.get('IGradeRepository');
    mockHistoryRepository = module.get('IGradeHistoryRepository');
    mockClassRepository = module.get('IClassRepository');
    mockEnrollmentRepository = module.get('IEnrollmentRepository');
  });

  describe('createAssessment', () => {
    it('should create assessment successfully', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockAssessmentRepository.findByClassAndTeacher.mockResolvedValue([]);
      mockAssessmentRepository.create.mockResolvedValue(mockAssessment);

      const assessmentData = {
        classId: 'class1',
        title: 'Quiz 1',
        type: 'quiz' as const,
        maxScore: 50,
        weight: 10,
      };

      const result = await service.createAssessment('teacher1', assessmentData);

      expect(result).toEqual(mockAssessment);
      expect(mockAssessmentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          teacherId: 'teacher1',
          title: 'Quiz 1',
          isPublished: false,
        })
      );
    });

    it('should throw error if total weight exceeds 100%', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      const existingAssessment = { ...mockAssessment, weight: 60 };
      mockAssessmentRepository.findByClassAndTeacher.mockResolvedValue([existingAssessment]);

      const assessmentData = {
        classId: 'class1',
        title: 'Final Exam',
        type: 'final' as const,
        maxScore: 100,
        weight: 50, // This would make total 110%
      };

      await expect(service.createAssessment('teacher1', assessmentData))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error for unauthorized teacher', async () => {
      const unauthorizedClass = { ...mockClass, teacherId: 'other-teacher' };
      mockClassRepository.findById.mockResolvedValue(unauthorizedClass);

      const assessmentData = {
        classId: 'class1',
        title: 'Quiz 1',
        type: 'quiz' as const,
        maxScore: 50,
        weight: 10,
      };

      await expect(service.createAssessment('teacher1', assessmentData))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateAssessment', () => {
    it('should update assessment successfully', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockGradeRepository.findByAssessmentId.mockResolvedValue([]);
      const updatedAssessment = { ...mockAssessment, title: 'Updated Midterm' };
      mockAssessmentRepository.update.mockResolvedValue(updatedAssessment);

      const result = await service.updateAssessment('assessment1', 'teacher1', {
        title: 'Updated Midterm'
      });

      expect(result).toEqual(updatedAssessment);
    });

    it('should prevent max score change when grades exist', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockGradeRepository.findByAssessmentId.mockResolvedValue([mockGrade]);

      await expect(service.updateAssessment('assessment1', 'teacher1', {
        maxScore: 120
      })).rejects.toThrow(BadRequestException);
    });
  });

  describe('createGrade', () => {
    it('should create grade successfully', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockGradeRepository.findByStudentAndAssessment.mockResolvedValue(null);
      mockGradeRepository.create.mockResolvedValue(mockGrade);
      mockHistoryRepository.create.mockResolvedValue({} as any);

      const gradeData = {
        studentId: 'student1',
        assessmentId: 'assessment1',
        score: 85,
      };

      const result = await service.createGrade('teacher1', gradeData);

      expect(result).toEqual(mockGrade);
      expect(mockGradeRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          score: 85,
          percentage: 85,
          letterGrade: 'B',
          teacherId: 'teacher1',
        })
      );
    });

    it('should prevent duplicate grades', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockGradeRepository.findByStudentAndAssessment.mockResolvedValue(mockGrade);

      const gradeData = {
        studentId: 'student1',
        assessmentId: 'assessment1',
        score: 85,
      };

      await expect(service.createGrade('teacher1', gradeData))
        .rejects.toThrow(BadRequestException);
    });

    it('should validate score within range', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockGradeRepository.findByStudentAndAssessment.mockResolvedValue(null);

      const gradeData = {
        studentId: 'student1',
        assessmentId: 'assessment1',
        score: 150, // Exceeds max score of 100
      };

      await expect(service.createGrade('teacher1', gradeData))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('updateGrade', () => {
    it('should update grade successfully', async () => {
      mockGradeRepository.findById.mockResolvedValue(mockGrade);
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      const updatedGrade = { ...mockGrade, score: 90, percentage: 90 };
      mockGradeRepository.update.mockResolvedValue(updatedGrade);
      mockHistoryRepository.create.mockResolvedValue({} as any);

      const result = await service.updateGrade('grade1', 'teacher1', { score: 90 });

      expect(result).toEqual(updatedGrade);
      expect(mockHistoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'updated',
          previousScore: 85,
          newScore: 90,
        })
      );
    });

    it('should throw error for unauthorized teacher', async () => {
      const unauthorizedGrade = { ...mockGrade, teacherId: 'other-teacher' };
      mockGradeRepository.findById.mockResolvedValue(unauthorizedGrade);

      await expect(service.updateGrade('grade1', 'teacher1', { score: 90 }))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('bulkCreateGrades', () => {
    it('should create multiple grades successfully', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockGradeRepository.findByStudentAndAssessment.mockResolvedValue(null);
      mockGradeRepository.create.mockResolvedValue(mockGrade);
      mockHistoryRepository.create.mockResolvedValue({} as any);

      const bulkData = {
        assessmentId: 'assessment1',
        grades: [
          { studentId: 'student1', score: 85 },
          { studentId: 'student2', score: 92 },
        ],
      };

      const result = await service.bulkCreateGrades('teacher1', bulkData);

      expect(result).toHaveLength(2);
      expect(mockGradeRepository.create).toHaveBeenCalledTimes(2);
    });

    it('should skip existing grades in bulk create', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockClassRepository.findById.mockResolvedValue(mockClass);

      // First call returns existing grade, second returns null
      mockGradeRepository.findByStudentAndAssessment
        .mockResolvedValueOnce(mockGrade) // Existing grade for student1
        .mockResolvedValueOnce(null); // No grade for student2

      mockGradeRepository.create.mockResolvedValue(mockGrade);
      mockHistoryRepository.create.mockResolvedValue({} as any);

      const bulkData = {
        assessmentId: 'assessment1',
        grades: [
          { studentId: 'student1', score: 85 }, // Should be skipped
          { studentId: 'student2', score: 92 }, // Should be created
        ],
      };

      const result = await service.bulkCreateGrades('teacher1', bulkData);

      expect(result).toHaveLength(1); // Only one grade created
      expect(mockGradeRepository.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('excuseGrade', () => {
    it('should excuse grade successfully', async () => {
      mockGradeRepository.findById.mockResolvedValue(mockGrade);
      const excusedGrade = { ...mockGrade, isExcused: true, excuseReason: 'Medical emergency' };
      mockGradeRepository.update.mockResolvedValue(excusedGrade);
      mockHistoryRepository.create.mockResolvedValue({} as any);

      const result = await service.excuseGrade('grade1', 'teacher1', 'Medical emergency');

      expect(result).toEqual(excusedGrade);
      expect(mockGradeRepository.update).toHaveBeenCalledWith('grade1', {
        isExcused: true,
        excuseReason: 'Medical emergency',
        updatedAt: expect.any(Date),
      });
    });
  });

  describe('getAssessmentGrades', () => {
    it('should return grades for assessment', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockGradeRepository.findByAssessmentId.mockResolvedValue([mockGrade]);

      const result = await service.getAssessmentGrades('assessment1', 'teacher1');

      expect(result).toEqual([mockGrade]);
    });
  });

  describe('getClassGrades', () => {
    it('should return grades for class', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockGradeRepository.findByClassId.mockResolvedValue([mockGrade]);

      const result = await service.getClassGrades('class1', 'teacher1');

      expect(result).toEqual([mockGrade]);
    });
  });

  describe('deleteAssessment', () => {
    it('should delete assessment without grades', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockGradeRepository.findByAssessmentId.mockResolvedValue([]);
      mockAssessmentRepository.delete.mockResolvedValue();

      await service.deleteAssessment('assessment1', 'teacher1');

      expect(mockAssessmentRepository.delete).toHaveBeenCalledWith('assessment1');
    });

    it('should prevent deletion of assessment with grades', async () => {
      mockAssessmentRepository.findById.mockResolvedValue(mockAssessment);
      mockGradeRepository.findByAssessmentId.mockResolvedValue([mockGrade]);

      await expect(service.deleteAssessment('assessment1', 'teacher1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('publishAssessment', () => {
    it('should publish assessment successfully', async () => {
      const unpublishedAssessment = { ...mockAssessment, isPublished: false };
      mockAssessmentRepository.findById.mockResolvedValue(unpublishedAssessment);
      const publishedAssessment = { ...mockAssessment, isPublished: true };
      mockAssessmentRepository.update.mockResolvedValue(publishedAssessment);

      const result = await service.publishAssessment('assessment1', 'teacher1');

      expect(result).toEqual(publishedAssessment);
      expect(mockAssessmentRepository.update).toHaveBeenCalledWith('assessment1', {
        isPublished: true,
        updatedAt: expect.any(Date),
      });
    });
  });

  describe('getGradeHistory', () => {
    it('should return grade history', async () => {
      mockGradeRepository.findById.mockResolvedValue(mockGrade);
      const mockHistory = [{ id: 'history1', action: 'created' }];
      mockHistoryRepository.findByGradeId.mockResolvedValue(mockHistory as any);

      const result = await service.getGradeHistory('grade1', 'teacher1');

      expect(result).toEqual(mockHistory);
    });

    it('should throw error for unauthorized access to grade history', async () => {
      const unauthorizedGrade = { ...mockGrade, teacherId: 'other-teacher' };
      mockGradeRepository.findById.mockResolvedValue(unauthorizedGrade);

      await expect(service.getGradeHistory('grade1', 'teacher1'))
        .rejects.toThrow(ForbiddenException);
    });
  });
});