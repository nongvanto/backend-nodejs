import { Test, TestingModule } from '@nestjs/testing';
import { PaymentTrackingService } from '@application/services/payment-tracking.service';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { Student } from '@domain/entities/education/Student';
import { Course } from '@domain/entities/education/Course';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('PaymentTrackingService', () => {
  let service: PaymentTrackingService;
  let mockEnrollmentRepository: jest.Mocked<IEnrollmentRepository>;
  let mockStudentRepository: jest.Mocked<IStudentRepository>;
  let mockCourseRepository: jest.Mocked<ICourseRepository>;

  const mockStudent: Student = {
    id: 'student-456',
    studentCode: 'STU2024001',
    name: 'John',
    lastname: 'Doe',
    email: 'john.doe@email.com',
    phone: '1234567890',
    dateOfBirth: new Date('1995-05-15'),
    address: '123 Main St',
    emergencyContact: 'Jane Doe',
    emergencyPhone: '0987654321',
    enrollmentDate: new Date('2024-01-01'),
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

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

    const mockStudentRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByStudentCode: jest.fn(),
      findByEmail: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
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
        PaymentTrackingService,
        {
          provide: 'IEnrollmentRepository',
          useValue: mockEnrollmentRepo,
        },
        {
          provide: 'IStudentRepository',
          useValue: mockStudentRepo,
        },
        {
          provide: 'ICourseRepository',
          useValue: mockCourseRepo,
        },
      ],
    }).compile();

    service = module.get<PaymentTrackingService>(PaymentTrackingService);
    mockEnrollmentRepository = module.get('IEnrollmentRepository');
    mockStudentRepository = module.get('IStudentRepository');
    mockCourseRepository = module.get('ICourseRepository');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('recordPayment', () => {
    it('should record payment successfully', async () => {
      const paymentData = {
        enrollmentId: 'enrollment-123',
        amount: 300000,
        paymentMethod: 'cash' as const,
        transactionId: 'TXN123',
        notes: 'Payment for TOEIC course',
        processedBy: 'admin-123',
      };

      const updatedEnrollment = { ...mockEnrollment, totalPaid: 800000, paymentStatus: 'partial' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);
      mockEnrollmentRepository.update.mockResolvedValue(updatedEnrollment);

      const result = await service.recordPayment(paymentData);

      expect(result.payment.amount).toBe(300000);
      expect(result.payment.paymentMethod).toBe('cash');
      expect(result.payment.status).toBe('completed');
      expect(result.updatedEnrollment.totalPaid).toBe(800000);
      expect(result.updatedEnrollment.paymentStatus).toBe('partial');
    });

    it('should throw error for zero or negative payment', async () => {
      const paymentData = {
        enrollmentId: 'enrollment-123',
        amount: 0,
        paymentMethod: 'cash' as const,
      };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);

      await expect(service.recordPayment(paymentData)).rejects.toThrow(BadRequestException);
    });

    it('should throw error if payment exceeds remaining balance', async () => {
      const paymentData = {
        enrollmentId: 'enrollment-123',
        amount: 2000000,
        paymentMethod: 'cash' as const,
      };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      await expect(service.recordPayment(paymentData)).rejects.toThrow(BadRequestException);
    });

    it('should set status to completed when fully paid', async () => {
      const paymentData = {
        enrollmentId: 'enrollment-123',
        amount: 1300000,
        paymentMethod: 'bank_transfer' as const,
      };

      const updatedEnrollment = { ...mockEnrollment, totalPaid: 1800000, paymentStatus: 'completed' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);
      mockEnrollmentRepository.update.mockResolvedValue(updatedEnrollment);

      const result = await service.recordPayment(paymentData);

      expect(result.updatedEnrollment.paymentStatus).toBe('completed');
    });

    it('should throw NotFoundException if enrollment not found', async () => {
      const paymentData = {
        enrollmentId: 'nonexistent',
        amount: 100000,
        paymentMethod: 'cash' as const,
      };

      mockEnrollmentRepository.findById.mockResolvedValue(null);

      await expect(service.recordPayment(paymentData)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getOverdueAlerts', () => {
    it('should return overdue alerts with correct calculations', async () => {
      const oldDate = new Date('2023-01-01');
      const overdueEnrollment = { ...mockEnrollment, enrollmentDate: oldDate };

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [overdueEnrollment],
        total: 1,
      });
      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.getOverdueAlerts(30);

      expect(result).toHaveLength(1);
      expect(result[0].studentName).toBe('John Doe');
      expect(result[0].courseName).toBe('TOEIC Course');
      expect(result[0].totalAmount).toBe(1800000);
      expect(result[0].remainingAmount).toBe(1300000);
      expect(result[0].daysOverdue).toBeGreaterThan(0);
    });

    it('should sort alerts by days overdue in descending order', async () => {
      const oldDate1 = new Date('2023-01-01');
      const oldDate2 = new Date('2023-06-01');
      const enrollment1 = { ...mockEnrollment, id: 'enr1', enrollmentDate: oldDate1 };
      const enrollment2 = { ...mockEnrollment, id: 'enr2', enrollmentDate: oldDate2 };

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [enrollment1, enrollment2],
        total: 2,
      });
      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.getOverdueAlerts(30);

      expect(result).toHaveLength(2);
      expect(result[0].daysOverdue).toBeGreaterThan(result[1].daysOverdue);
    });

    it('should exclude recent enrollments', async () => {
      const recentDate = new Date();
      const recentEnrollment = { ...mockEnrollment, enrollmentDate: recentDate };

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [recentEnrollment],
        total: 1,
      });

      const result = await service.getOverdueAlerts(30);

      expect(result).toHaveLength(0);
    });
  });

  describe('markEnrollmentsOverdue', () => {
    it('should mark enrollments as overdue', async () => {
      const updatedEnrollment = { ...mockEnrollment, paymentStatus: 'overdue' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockEnrollmentRepository.update.mockResolvedValue(updatedEnrollment);

      const result = await service.markEnrollmentsOverdue(['enrollment-123']);

      expect(mockEnrollmentRepository.update).toHaveBeenCalledWith('enrollment-123', expect.objectContaining({
        paymentStatus: 'overdue',
      }));
      expect(result).toHaveLength(1);
      expect(result[0].paymentStatus).toBe('overdue');
    });

    it('should skip completed enrollments', async () => {
      const completedEnrollment = { ...mockEnrollment, paymentStatus: 'completed' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(completedEnrollment);

      const result = await service.markEnrollmentsOverdue(['enrollment-123']);

      expect(mockEnrollmentRepository.update).not.toHaveBeenCalled();
      expect(result).toHaveLength(0);
    });
  });

  describe('getPaymentSummary', () => {
    it('should generate payment summary', async () => {
      const enrollments = [
        { ...mockEnrollment, paymentStatus: 'completed' as const, totalPaid: 1800000 },
        { ...mockEnrollment, id: 'enr2', paymentStatus: 'partial' as const, totalPaid: 500000 },
        { ...mockEnrollment, id: 'enr3', paymentStatus: 'overdue' as const, totalPaid: 0 },
      ];

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments,
        total: 3,
      });

      const result = await service.getPaymentSummary();

      expect(result.totalPayments).toBe(3);
      expect(result.totalAmount).toBe(2300000);
      expect(result.completedPayments).toBe(1);
      expect(result.pendingPayments).toBe(1);
      expect(result.overduePayments).toBe(1);
      expect(result.averagePaymentAmount).toBe(2300000 / 3);
    });

    it('should handle empty enrollments list', async () => {
      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [],
        total: 0,
      });

      const result = await service.getPaymentSummary();

      expect(result.totalPayments).toBe(0);
      expect(result.totalAmount).toBe(0);
      expect(result.averagePaymentAmount).toBe(0);
    });
  });

  describe('generatePaymentReminders', () => {
    it('should generate payment reminders for pending payments', async () => {
      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [mockEnrollment],
        total: 1,
      });
      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.generatePaymentReminders(7);

      expect(result).toHaveLength(1);
      expect(result[0].remainingAmount).toBe(1300000);
      expect(result[0].studentEmail).toBe('john.doe@email.com');
    });

    it('should exclude fully paid enrollments', async () => {
      const fullyPaidEnrollment = { ...mockEnrollment, totalPaid: 1800000 };

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [fullyPaidEnrollment],
        total: 1,
      });
      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockCourseRepository.findById.mockResolvedValue(mockCourse);

      const result = await service.generatePaymentReminders(7);

      expect(result).toHaveLength(0);
    });
  });
});