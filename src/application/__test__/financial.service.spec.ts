import { Test, TestingModule } from '@nestjs/testing';
import { FinancialService } from '@application/services/financial.service';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { Course } from '@domain/entities/education/Course';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('FinancialService', () => {
  let service: FinancialService;
  let mockEnrollmentRepository: jest.Mocked<IEnrollmentRepository>;
  let mockCourseRepository: jest.Mocked<ICourseRepository>;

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

  const mockEnrollment: Enrollment = {
    id: 'enrollment-123',
    studentId: 'student-456',
    classId: 'course-123',
    enrollmentDate: new Date('2024-01-01'),
    status: 'enrolled',
    discountPercentage: 10,
    totalPaid: 500000,
    paymentStatus: 'partial',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockEnrollmentRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByStudentId: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByClassId: jest.fn(),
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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FinancialService,
        {
          provide: 'IEnrollmentRepository',
          useValue: mockEnrollmentRepo,
        },
        {
          provide: 'ICourseRepository',
          useValue: mockCourseRepo,
        },
      ],
    }).compile();

    service = module.get<FinancialService>(FinancialService);
    mockEnrollmentRepository = module.get('IEnrollmentRepository');
    mockCourseRepository = module.get('ICourseRepository');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculateFees', () => {
    it('should calculate fees correctly', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.calculateFees('enrollment-123');

      expect(result.coursePrice).toBe(2000000);
      expect(result.discountPercentage).toBe(10);
      expect(result.discountAmount).toBe(200000);
      expect(result.finalAmount).toBe(1800000);
      expect(result.totalPaid).toBe(500000);
      expect(result.remainingAmount).toBe(1300000);
      expect(result.paymentStatus).toBe('partial');
    });

    it('should throw NotFoundException if enrollment not found', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(null);

      await expect(service.calculateFees('nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if course not found', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(null);

      await expect(service.calculateFees('enrollment-123')).rejects.toThrow(NotFoundException);
    });

    it('should handle completed payment status', async () => {
      const completedEnrollment = { ...mockEnrollment, totalPaid: 1800000 };
      mockEnrollmentRepository.findById.mockResolvedValue(completedEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.calculateFees('enrollment-123');

      expect(result.paymentStatus).toBe('completed');
      expect(result.remainingAmount).toBe(0);
    });
  });

  describe('updatePayment', () => {
    it('should update payment successfully', async () => {
      const updatedEnrollment = { ...mockEnrollment, totalPaid: 800000, paymentStatus: 'partial' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);
      mockEnrollmentRepository.update.mockResolvedValue(updatedEnrollment);

      const result = await service.updatePayment('enrollment-123', { amountPaid: 300000 });

      expect(mockEnrollmentRepository.update).toHaveBeenCalledWith('enrollment-123', expect.objectContaining({
        totalPaid: 800000,
        paymentStatus: 'partial',
      }));
      expect(result).toEqual(updatedEnrollment);
    });

    it('should throw error for negative payment amount', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);

      await expect(service.updatePayment('enrollment-123', { amountPaid: -100 }))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error if payment exceeds final amount', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      await expect(service.updatePayment('enrollment-123', { amountPaid: 2000000 }))
        .rejects.toThrow(BadRequestException);
    });

    it('should automatically set status to completed when fully paid', async () => {
      const updatedEnrollment = { ...mockEnrollment, totalPaid: 1800000, paymentStatus: 'completed' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);
      mockEnrollmentRepository.update.mockResolvedValue(updatedEnrollment);

      await service.updatePayment('enrollment-123', { amountPaid: 1300000 });

      expect(mockEnrollmentRepository.update).toHaveBeenCalledWith('enrollment-123', expect.objectContaining({
        totalPaid: 1800000,
        paymentStatus: 'completed',
      }));
    });
  });

  describe('getOverdueEnrollments', () => {
    it('should return overdue enrollments', async () => {
      const oldDate = new Date('2023-01-01');
      const overdueEnrollment = { ...mockEnrollment, enrollmentDate: oldDate };

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [overdueEnrollment],
        total: 1,
      });

      const result = await service.getOverdueEnrollments(30);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(overdueEnrollment);
    });

    it('should filter out recent enrollments', async () => {
      const recentDate = new Date();
      const recentEnrollment = { ...mockEnrollment, enrollmentDate: recentDate };

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [recentEnrollment],
        total: 1,
      });

      const result = await service.getOverdueEnrollments(30);

      expect(result).toHaveLength(0);
    });
  });

  describe('markAsOverdue', () => {
    it('should mark enrollments as overdue', async () => {
      const updatedEnrollment = { ...mockEnrollment, paymentStatus: 'overdue' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockEnrollmentRepository.update.mockResolvedValue(updatedEnrollment);

      const result = await service.markAsOverdue(['enrollment-123']);

      expect(mockEnrollmentRepository.update).toHaveBeenCalledWith('enrollment-123', expect.objectContaining({
        paymentStatus: 'overdue',
      }));
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(updatedEnrollment);
    });

    it('should skip completed enrollments', async () => {
      const completedEnrollment = { ...mockEnrollment, paymentStatus: 'completed' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(completedEnrollment);

      const result = await service.markAsOverdue(['enrollment-123']);

      expect(mockEnrollmentRepository.update).not.toHaveBeenCalled();
      expect(result).toHaveLength(0);
    });
  });

  describe('getFinancialSummary', () => {
    it('should generate financial summary', async () => {
      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [mockEnrollment],
        total: 1,
      });
      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.getFinancialSummary();

      expect(result.totalRevenue).toBe(1800000);
      expect(result.totalPaid).toBe(500000);
      expect(result.enrollmentCount).toBe(1);
      expect(result.pendingPayments).toBe(1);
    });

    it('should handle multiple enrollments with different statuses', async () => {
      const completedEnrollment = {
        ...mockEnrollment,
        id: 'enrollment-456',
        totalPaid: 1800000,
        paymentStatus: 'completed' as const
      };
      const overdueEnrollment = {
        ...mockEnrollment,
        id: 'enrollment-789',
        paymentStatus: 'overdue' as const
      };

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [mockEnrollment, completedEnrollment, overdueEnrollment],
        total: 3,
      });
      mockEnrollmentRepository.findById.mockResolvedValueOnce(mockEnrollment);
      mockEnrollmentRepository.findById.mockResolvedValueOnce(completedEnrollment);
      mockEnrollmentRepository.findById.mockResolvedValueOnce(overdueEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.getFinancialSummary();

      expect(result.enrollmentCount).toBe(3);
      expect(result.completedPayments).toBe(1);
      expect(result.pendingPayments).toBe(1);
      expect(result.overduePayments).toBe(1);
    });
  });
});