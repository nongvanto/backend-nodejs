import { Test, TestingModule } from '@nestjs/testing';
import { EnrollmentService } from '@application/services/enrollment.service';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { Student } from '@domain/entities/education/Student';

describe('EnrollmentService', () => {
  let service: EnrollmentService;
  let mockEnrollmentRepository: jest.Mocked<IEnrollmentRepository>;
  let mockStudentRepository: jest.Mocked<IStudentRepository>;

  const mockStudent: Student = {
    id: 'student-123',
    studentCode: 'STU24001',
    name: 'John',
    lastname: 'Doe',
    email: 'john.doe@email.com',
    enrollmentDate: new Date(),
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockEnrollment: Enrollment = {
    id: 'enrollment-123',
    studentId: 'student-123',
    classId: 'class-456',
    enrollmentDate: new Date(),
    status: 'enrolled',
    discountPercentage: 10,
    discountReason: 'Early bird discount',
    totalPaid: 0,
    paymentStatus: 'pending',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockEnrollmentRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByStudentId: jest.fn(),
      findByClassId: jest.fn(),
      findByStudentAndClass: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findPendingPayments: jest.fn(),
    };

    const mockStudentRepo = {
      findById: jest.fn(),
      findByStudentCode: jest.fn(),
      findByEmail: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByClassId: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnrollmentService,
        {
          provide: 'IEnrollmentRepository',
          useValue: mockEnrollmentRepo,
        },
        {
          provide: 'IStudentRepository',
          useValue: mockStudentRepo,
        },
      ],
    }).compile();

    service = module.get<EnrollmentService>(EnrollmentService);
    mockEnrollmentRepository = module.get('IEnrollmentRepository');
    mockStudentRepository = module.get('IStudentRepository');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('enrollStudentInClass', () => {
    it('should enroll student successfully', async () => {
      const enrollmentData = {
        studentId: 'student-123',
        classId: 'class-456',
        discountPercentage: 10,
        discountReason: 'Early bird discount',
      };

      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockEnrollmentRepository.findByStudentAndClass.mockResolvedValue(null);
      mockEnrollmentRepository.create.mockResolvedValue(mockEnrollment);

      const result = await service.enrollStudentInClass(enrollmentData);

      expect(mockStudentRepository.findById).toHaveBeenCalledWith('student-123');
      expect(mockEnrollmentRepository.findByStudentAndClass).toHaveBeenCalledWith('student-123', 'class-456');
      expect(mockEnrollmentRepository.create).toHaveBeenCalled();
      expect(result).toEqual(mockEnrollment);
    });

    it('should throw error if student not found', async () => {
      const enrollmentData = {
        studentId: 'nonexistent',
        classId: 'class-456',
      };

      mockStudentRepository.findById.mockResolvedValue(null);

      await expect(service.enrollStudentInClass(enrollmentData)).rejects.toThrow('Student not found');
    });

    it('should throw error if student already enrolled', async () => {
      const enrollmentData = {
        studentId: 'student-123',
        classId: 'class-456',
      };

      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockEnrollmentRepository.findByStudentAndClass.mockResolvedValue(mockEnrollment);

      await expect(service.enrollStudentInClass(enrollmentData)).rejects.toThrow('Student is already enrolled in this class');
    });

    it('should validate discount percentage', async () => {
      const enrollmentData = {
        studentId: 'student-123',
        classId: 'class-456',
        discountPercentage: 150, // Invalid percentage
      };

      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockEnrollmentRepository.findByStudentAndClass.mockResolvedValue(null);

      await expect(service.enrollStudentInClass(enrollmentData)).rejects.toThrow('Discount percentage must be between 0 and 100');
    });
  });

  describe('findEnrollmentById', () => {
    it('should return enrollment if found', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);

      const result = await service.findEnrollmentById('enrollment-123');

      expect(mockEnrollmentRepository.findById).toHaveBeenCalledWith('enrollment-123');
      expect(result).toEqual(mockEnrollment);
    });

    it('should return null if enrollment not found', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(null);

      const result = await service.findEnrollmentById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('updateEnrollment', () => {
    it('should update enrollment successfully', async () => {
      const updateData = { discountPercentage: 15 };
      const updatedEnrollment = { ...mockEnrollment, discountPercentage: 15 };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockEnrollmentRepository.update.mockResolvedValue(updatedEnrollment);

      const result = await service.updateEnrollment('enrollment-123', updateData);

      expect(mockEnrollmentRepository.findById).toHaveBeenCalledWith('enrollment-123');
      expect(mockEnrollmentRepository.update).toHaveBeenCalledWith('enrollment-123', expect.objectContaining(updateData));
      expect(result).toEqual(updatedEnrollment);
    });

    it('should throw error if enrollment not found', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(null);

      await expect(service.updateEnrollment('nonexistent', { discountPercentage: 15 })).rejects.toThrow('Enrollment not found');
    });

    it('should validate status transitions', async () => {
      const updateData = { status: 'enrolled' as const };
      const completedEnrollment = { ...mockEnrollment, status: 'completed' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(completedEnrollment);

      await expect(service.updateEnrollment('enrollment-123', updateData)).rejects.toThrow();
    });
  });

  describe('completeEnrollment', () => {
    it('should complete enrollment with final grade', async () => {
      const completedEnrollment = { ...mockEnrollment, status: 'completed' as const, finalGrade: 85 };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockEnrollmentRepository.update.mockResolvedValue(completedEnrollment);

      const result = await service.completeEnrollment('enrollment-123', 85);

      expect(mockEnrollmentRepository.update).toHaveBeenCalledWith('enrollment-123', expect.objectContaining({
        status: 'completed',
        finalGrade: 85,
        completionDate: expect.any(Date),
      }));
      expect(result).toEqual(completedEnrollment);
    });

    it('should validate final grade range', async () => {
      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);

      await expect(service.completeEnrollment('enrollment-123', 150)).rejects.toThrow('Final grade must be between 0 and 100');
    });
  });

  describe('updatePayment', () => {
    it('should update payment successfully', async () => {
      const paymentData = { amountPaid: 500000, paymentStatus: 'partial' as const };
      const updatedEnrollment = { ...mockEnrollment, totalPaid: 500000, paymentStatus: 'partial' as const };

      mockEnrollmentRepository.findById.mockResolvedValue(mockEnrollment);
      mockEnrollmentRepository.update.mockResolvedValue(updatedEnrollment);

      const result = await service.updatePayment('enrollment-123', paymentData);

      expect(mockEnrollmentRepository.update).toHaveBeenCalledWith('enrollment-123', expect.objectContaining({
        totalPaid: 500000,
        paymentStatus: 'partial',
      }));
      expect(result).toEqual(updatedEnrollment);
    });

    it('should validate negative payment amount', async () => {
      const paymentData = { amountPaid: -100 };

      await expect(service.updatePayment('enrollment-123', paymentData)).rejects.toThrow('Payment amount cannot be negative');
    });
  });

  describe('findPendingPayments', () => {
    it('should return enrollments with pending payments', async () => {
      const pendingEnrollments = [mockEnrollment];
      mockEnrollmentRepository.findPendingPayments.mockResolvedValue(pendingEnrollments);

      const result = await service.findPendingPayments();

      expect(mockEnrollmentRepository.findPendingPayments).toHaveBeenCalled();
      expect(result).toEqual(pendingEnrollments);
    });
  });
});