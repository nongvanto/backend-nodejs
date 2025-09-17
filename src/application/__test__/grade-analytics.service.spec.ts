import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { GradeAnalyticsService } from '../services/grade-analytics.service';
import { IGradeRepository } from '@domain/interfaces/repositories/education/grade-repository.interface';
import { IAssessmentRepository } from '@domain/interfaces/repositories/education/assessment-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { Grade } from '@domain/entities/education/Grade';
import { Assessment } from '@domain/entities/education/Assessment';
import { Class } from '@domain/entities/education/Class';
import { Enrollment } from '@domain/entities/education/Enrollment';

describe('GradeAnalyticsService', () => {
  let service: GradeAnalyticsService;
  let mockGradeRepository: jest.Mocked<IGradeRepository>;
  let mockAssessmentRepository: jest.Mocked<IAssessmentRepository>;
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
    const mockGradeRepo = {
      findByClassId: jest.fn(),
      findByStudentAndClass: jest.fn(),
      findByAssessmentId: jest.fn(),
    };

    const mockAssessmentRepo = {
      findByClassAndTeacher: jest.fn(),
      findByTeacherId: jest.fn(),
      findByClassId: jest.fn(),
    };

    const mockClassRepo = {
      findById: jest.fn(),
      findByTeacherId: jest.fn(),
      findAll: jest.fn(),
    };

    const mockEnrollmentRepo = {
      findByClassId: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GradeAnalyticsService,
        { provide: 'IGradeRepository', useValue: mockGradeRepo },
        { provide: 'IAssessmentRepository', useValue: mockAssessmentRepo },
        { provide: 'IClassRepository', useValue: mockClassRepo },
        { provide: 'IEnrollmentRepository', useValue: mockEnrollmentRepo },
      ],
    }).compile();

    service = module.get<GradeAnalyticsService>(GradeAnalyticsService);
    mockGradeRepository = module.get('IGradeRepository');
    mockAssessmentRepository = module.get('IAssessmentRepository');
    mockClassRepository = module.get('IClassRepository');
    mockEnrollmentRepository = module.get('IEnrollmentRepository');
  });

  describe('getClassPerformanceAnalytics', () => {
    it('should return class performance analytics', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockEnrollmentRepository.findByClassId.mockResolvedValue([mockEnrollment]);
      mockGradeRepository.findByClassId.mockResolvedValue([mockGrade]);
      mockAssessmentRepository.findByClassAndTeacher.mockResolvedValue([mockAssessment]);
      mockAssessmentRepository.findByClassId.mockResolvedValue([mockAssessment]);
      mockGradeRepository.findByStudentAndClass.mockResolvedValue([mockGrade]);

      const result = await service.getClassPerformanceAnalytics('class1', 'teacher1');

      expect(result).toHaveProperty('classId', 'class1');
      expect(result).toHaveProperty('className', 'Math 101');
      expect(result).toHaveProperty('totalStudents', 1);
      expect(result).toHaveProperty('gradeDistribution');
      expect(result).toHaveProperty('assessmentAverages');
      expect(result).toHaveProperty('topPerformers');
      expect(result).toHaveProperty('atRiskStudents');
      expect(result.gradeDistribution.B).toBe(1);
    });

    it('should throw error for unauthorized teacher', async () => {
      const unauthorizedClass = { ...mockClass, teacherId: 'other-teacher' };
      mockClassRepository.findById.mockResolvedValue(unauthorizedClass);

      await expect(service.getClassPerformanceAnalytics('class1', 'teacher1'))
        .rejects.toThrow(ForbiddenException);
    });

    it('should throw error for non-existent class', async () => {
      mockClassRepository.findById.mockResolvedValue(null);

      await expect(service.getClassPerformanceAnalytics('invalid', 'teacher1'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('getStudentPerformanceDetail', () => {
    it('should return student performance details', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockGradeRepository.findByStudentAndClass.mockResolvedValue([mockGrade]);
      mockAssessmentRepository.findByClassId.mockResolvedValue([mockAssessment]);

      const result = await service.getStudentPerformanceDetail('student1', 'class1', 'teacher1');

      expect(result).toHaveProperty('studentId', 'student1');
      expect(result).toHaveProperty('currentGPA');
      expect(result).toHaveProperty('averageScore', 85);
      expect(result).toHaveProperty('letterGrade', 'B');
      expect(result).toHaveProperty('totalAssignments', 1);
      expect(result).toHaveProperty('completedAssignments', 1);
    });
  });

  describe('getTeacherGradeOverview', () => {
    it('should return teacher grade overview', async () => {
      mockClassRepository.findByTeacherId.mockResolvedValue([mockClass]);
      mockAssessmentRepository.findByTeacherId.mockResolvedValue([mockAssessment]);
      mockEnrollmentRepository.findByClassId.mockResolvedValue([mockEnrollment]);
      mockGradeRepository.findByAssessmentId.mockResolvedValue([mockGrade]);

      const result = await service.getTeacherGradeOverview('teacher1');

      expect(result).toHaveProperty('totalClasses', 1);
      expect(result).toHaveProperty('totalStudents', 1);
      expect(result).toHaveProperty('pendingGrades', 0); // 1 student, 1 grade = 0 pending
      expect(result).toHaveProperty('upcomingDeadlines');
      expect(result).toHaveProperty('recentActivity');
    });

    it('should calculate pending grades correctly', async () => {
      mockClassRepository.findByTeacherId.mockResolvedValue([mockClass]);
      mockAssessmentRepository.findByTeacherId.mockResolvedValue([mockAssessment]);
      mockEnrollmentRepository.findByClassId.mockResolvedValue([
        mockEnrollment,
        { ...mockEnrollment, id: 'enrollment2', studentId: 'student2' }
      ]);
      mockGradeRepository.findByAssessmentId.mockResolvedValue([mockGrade]); // Only 1 grade for 2 students

      const result = await service.getTeacherGradeOverview('teacher1');

      expect(result.pendingGrades).toBe(1); // 2 students - 1 grade = 1 pending
    });
  });

  describe('getGradeTrends', () => {
    it('should return grade trends for month timeframe', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      const recentGrade = {
        ...mockGrade,
        gradedDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
      };
      mockGradeRepository.findByClassId.mockResolvedValue([recentGrade]);

      const result = await service.getGradeTrends('class1', 'teacher1', 'month');

      expect(result).toHaveProperty('averagesByWeek');
      expect(result).toHaveProperty('improvingStudents');
      expect(result).toHaveProperty('decliningStudents');
      expect(Array.isArray(result.averagesByWeek)).toBe(true);
    });

    it('should identify improving and declining students', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);

      // Create grades showing improvement for student1
      const grades = [
        { ...mockGrade, studentId: 'student1', percentage: 70, gradedDate: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000) },
        { ...mockGrade, studentId: 'student1', percentage: 75, gradedDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
        { ...mockGrade, studentId: 'student1', percentage: 85, gradedDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        // Declining student2
        { ...mockGrade, studentId: 'student2', percentage: 90, gradedDate: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000) },
        { ...mockGrade, studentId: 'student2', percentage: 80, gradedDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
        { ...mockGrade, studentId: 'student2', percentage: 70, gradedDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      ];

      mockGradeRepository.findByClassId.mockResolvedValue(grades);

      const result = await service.getGradeTrends('class1', 'teacher1', 'month');

      expect(result.improvingStudents).toContain('student1');
      expect(result.decliningStudents).toContain('student2');
    });
  });

  describe('edge cases', () => {
    it('should handle empty grade data', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockEnrollmentRepository.findByClassId.mockResolvedValue([mockEnrollment]);
      mockGradeRepository.findByClassId.mockResolvedValue([]);
      mockAssessmentRepository.findByClassAndTeacher.mockResolvedValue([mockAssessment]);
      mockAssessmentRepository.findByClassId.mockResolvedValue([mockAssessment]);
      mockGradeRepository.findByStudentAndClass.mockResolvedValue([]);

      const result = await service.getClassPerformanceAnalytics('class1', 'teacher1');

      expect(result.averageGPA).toBe(0);
      expect(result.topPerformers).toHaveLength(1); // Still has 1 student with 0 performance
      expect(result.topPerformers[0].averageScore).toBe(0);
    });

    it('should handle enrollment repository returning object format', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      // Mock enrollment repository returning object with enrollments array
      mockEnrollmentRepository.findByClassId.mockResolvedValue({
        enrollments: [mockEnrollment],
        total: 1
      } as any);
      mockGradeRepository.findByClassId.mockResolvedValue([mockGrade]);
      mockAssessmentRepository.findByClassAndTeacher.mockResolvedValue([mockAssessment]);
      mockAssessmentRepository.findByClassId.mockResolvedValue([mockAssessment]);
      mockGradeRepository.findByStudentAndClass.mockResolvedValue([mockGrade]);

      const result = await service.getClassPerformanceAnalytics('class1', 'teacher1');

      expect(result.totalStudents).toBe(1);
    });

    it('should handle missing assessments', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockEnrollmentRepository.findByClassId.mockResolvedValue([mockEnrollment]);
      mockGradeRepository.findByClassId.mockResolvedValue([]);
      mockAssessmentRepository.findByClassAndTeacher.mockResolvedValue([]);
      mockAssessmentRepository.findByClassId.mockResolvedValue([]);
      mockGradeRepository.findByStudentAndClass.mockResolvedValue([]);

      const result = await service.getClassPerformanceAnalytics('class1', 'teacher1');

      expect(result.assessmentAverages).toHaveLength(0);
    });
  });
});