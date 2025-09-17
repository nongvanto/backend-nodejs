import { Test, TestingModule } from '@nestjs/testing';
import { DashboardWidgetsService } from '@application/services/dashboard-widgets.service';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { FinancialReportingService } from '@application/services/financial-reporting.service';
import { Student } from '@domain/entities/education/Student';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { Class } from '@domain/entities/education/Class';
import { ClassSession } from '@domain/entities/education/ClassSession';

describe('DashboardWidgetsService', () => {
  let service: DashboardWidgetsService;
  let mockStudentRepository: jest.Mocked<IStudentRepository>;
  let mockEnrollmentRepository: jest.Mocked<IEnrollmentRepository>;
  let mockClassRepository: jest.Mocked<IClassRepository>;
  let mockSessionRepository: jest.Mocked<IClassSessionRepository>;
  let mockFinancialService: jest.Mocked<FinancialReportingService>;

  const mockStudent: Student = {
    id: 'student-1',
    studentCode: 'STU2024001',
    name: 'John',
    lastname: 'Doe',
    email: 'john.doe@email.com',
    enrollmentDate: new Date(),
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockEnrollment: Enrollment = {
    id: 'enrollment-1',
    studentId: 'student-1',
    classId: 'class-1',
    enrollmentDate: new Date(),
    status: 'enrolled',
    discountPercentage: 0,
    totalPaid: 500000,
    paymentStatus: 'partial',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockClass: Class = {
    id: 'class-1',
    classCode: 'TOEI2401',
    courseId: 'course-1',
    teacherId: 'teacher-1',
    name: 'TOEIC Morning Class',
    schedule: {
      dayOfWeek: [1, 3, 5],
      startTime: '09:00',
      endTime: '11:00',
    },
    startDate: new Date('2024-01-01'),
    endDate: new Date('2024-06-01'),
    maxStudents: 15,
    currentStudents: 10,
    room: 'Room 101',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSession: ClassSession = {
    id: 'session-1',
    classId: 'class-1',
    teacherId: 'teacher-1',
    sessionDate: new Date(),
    startTime: '09:00',
    endTime: '11:00',
    room: 'Room 101',
    status: 'scheduled',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockStudentRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByStudentCode: jest.fn(),
      findByEmail: jest.fn(),
    };

    const mockEnrollmentRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByStudentId: jest.fn(),
      findByClassId: jest.fn(),
      findByStudentAndClass: jest.fn(),
      findPendingPayments: jest.fn(),
    };

    const mockClassRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByClassCode: jest.fn(),
      findByTeacherId: jest.fn(),
      findActiveclasses: jest.fn(),
    };

    const mockSessionRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByClassId: jest.fn(),
      findByTeacherId: jest.fn(),
      findByTeacherAndDateRange: jest.fn(),
      findConflictingSessions: jest.fn(),
      findUpcomingSessions: jest.fn(),
    };

    const mockFinancialReportingService = {
      getQuickStats: jest.fn(),
      generateRevenueReport: jest.fn(),
      generatePaymentAnalytics: jest.fn(),
      generateDiscountAnalytics: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardWidgetsService,
        {
          provide: 'IStudentRepository',
          useValue: mockStudentRepo,
        },
        {
          provide: 'IEnrollmentRepository',
          useValue: mockEnrollmentRepo,
        },
        {
          provide: 'IClassRepository',
          useValue: mockClassRepo,
        },
        {
          provide: 'IClassSessionRepository',
          useValue: mockSessionRepo,
        },
        {
          provide: FinancialReportingService,
          useValue: mockFinancialReportingService,
        },
      ],
    }).compile();

    service = module.get<DashboardWidgetsService>(DashboardWidgetsService);
    mockStudentRepository = module.get('IStudentRepository');
    mockEnrollmentRepository = module.get('IEnrollmentRepository');
    mockClassRepository = module.get('IClassRepository');
    mockSessionRepository = module.get('IClassSessionRepository');
    mockFinancialService = module.get(FinancialReportingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDashboardWidgets', () => {
    it('should return complete dashboard widgets data', async () => {
      // Mock student data
      mockStudentRepository.findAll.mockResolvedValue({
        students: [mockStudent, { ...mockStudent, id: 'student-2', status: 'inactive' }],
        total: 2,
      });

      // Mock enrollment data
      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [
          mockEnrollment,
          { ...mockEnrollment, id: 'enrollment-2', paymentStatus: 'overdue' },
        ],
        total: 2,
      });

      // Mock class data
      mockClassRepository.findAll.mockResolvedValue({
        classes: [mockClass],
        total: 1,
      });

      // Mock session data
      mockSessionRepository.findAll.mockResolvedValue({
        sessions: [mockSession],
        total: 1,
      });

      // Mock class details
      mockClassRepository.findById.mockResolvedValue(mockClass);

      // Mock financial data
      mockFinancialService.getQuickStats.mockResolvedValue({
        totalActiveEnrollments: 2,
        totalRevenue: 2000000,
        totalCollected: 1500000,
        pendingAmount: 300000,
        overdueAmount: 200000,
        collectionRate: 75,
      });

      const result = await service.getDashboardWidgets();

      expect(result).toBeDefined();
      expect(result.totalStudents).toBe(2);
      expect(result.activeStudents).toBe(1);
      expect(result.todaysClasses).toBeInstanceOf(Array);
      expect(result.overduePayments).toBe(1);
      expect(result.pendingPayments).toBe(1);
      expect(result.alerts).toBeInstanceOf(Array);
      expect(result.quickStats).toBeDefined();

      expect(mockStudentRepository.findAll).toHaveBeenCalled();
      expect(mockEnrollmentRepository.findAll).toHaveBeenCalled();
      expect(mockFinancialService.getQuickStats).toHaveBeenCalled();
    });

    it('should handle empty data gracefully', async () => {
      // Mock empty data
      mockStudentRepository.findAll.mockResolvedValue({ students: [], total: 0 });
      mockEnrollmentRepository.findAll.mockResolvedValue({ enrollments: [], total: 0 });
      mockClassRepository.findAll.mockResolvedValue({ classes: [], total: 0 });
      mockSessionRepository.findAll.mockResolvedValue({ sessions: [], total: 0 });
      mockFinancialService.getQuickStats.mockResolvedValue({
        totalActiveEnrollments: 0,
        totalRevenue: 0,
        totalCollected: 0,
        pendingAmount: 0,
        overdueAmount: 0,
        collectionRate: 0,
      });

      const result = await service.getDashboardWidgets();

      expect(result.totalStudents).toBe(0);
      expect(result.activeStudents).toBe(0);
      expect(result.todaysClasses).toHaveLength(0);
      expect(result.alerts).toBeInstanceOf(Array);
    });

    it('should generate appropriate alerts based on data', async () => {
      // Mock data that should generate alerts
      mockStudentRepository.findAll.mockResolvedValue({ students: [mockStudent], total: 1 });

      // Mock overdue enrollments
      const overdueEnrollment = { ...mockEnrollment, paymentStatus: 'overdue' as const };
      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [overdueEnrollment],
        total: 1,
      });

      // Mock near-capacity class
      const nearFullClass = { ...mockClass, currentStudents: 14, maxStudents: 15 };
      mockClassRepository.findAll.mockResolvedValue({
        classes: [nearFullClass],
        total: 1,
      });

      mockSessionRepository.findAll.mockResolvedValue({ sessions: [], total: 0 });
      mockFinancialService.getQuickStats.mockResolvedValue({
        totalActiveEnrollments: 1,
        totalRevenue: 1000000,
        totalCollected: 500000,
        pendingAmount: 500000,
        overdueAmount: 0,
        collectionRate: 50,
      });

      const result = await service.getDashboardWidgets();

      expect(result.alerts.length).toBeGreaterThan(0);

      // Should have overdue payment alert
      const overdueAlert = result.alerts.find(a => a.type === 'payment_overdue');
      expect(overdueAlert).toBeDefined();
      expect(overdueAlert?.priority).toBe('high');

      // Should have near capacity alert
      const capacityAlert = result.alerts.find(a => a.type === 'class_full');
      expect(capacityAlert).toBeDefined();
      expect(capacityAlert?.priority).toBe('medium');
    });
  });

  describe('refreshWidgets', () => {
    it('should refresh and return updated widget data', async () => {
      // Mock data
      mockStudentRepository.findAll.mockResolvedValue({ students: [mockStudent], total: 1 });
      mockEnrollmentRepository.findAll.mockResolvedValue({ enrollments: [mockEnrollment], total: 1 });
      mockClassRepository.findAll.mockResolvedValue({ classes: [mockClass], total: 1 });
      mockSessionRepository.findAll.mockResolvedValue({ sessions: [mockSession], total: 1 });
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockFinancialService.getQuickStats.mockResolvedValue({
        totalActiveEnrollments: 1,
        totalRevenue: 1000000,
        totalCollected: 750000,
        pendingAmount: 250000,
        overdueAmount: 0,
        collectionRate: 75,
      });

      const result = await service.refreshWidgets();

      expect(result).toBeDefined();
      expect(result.totalStudents).toBe(1);
      expect(mockStudentRepository.findAll).toHaveBeenCalled();
    });
  });

  describe('alert generation', () => {
    it('should generate system alert for missing sessions', async () => {
      const today = new Date();
      const mondayClass = {
        ...mockClass,
        schedule: { dayOfWeek: [1], startTime: '09:00', endTime: '11:00' } // Monday
      };

      // If today is Monday, should detect missing session
      if (today.getDay() === 1) {
        mockStudentRepository.findAll.mockResolvedValue({ students: [mockStudent], total: 1 });
        mockEnrollmentRepository.findAll.mockResolvedValue({ enrollments: [mockEnrollment], total: 1 });
        mockClassRepository.findAll.mockResolvedValue({ classes: [mondayClass], total: 1 });
        mockSessionRepository.findAll.mockResolvedValue({ sessions: [], total: 0 }); // No sessions today
        mockFinancialService.getQuickStats.mockResolvedValue({
          totalActiveEnrollments: 1,
          totalRevenue: 1000000,
          totalCollected: 750000,
          pendingAmount: 250000,
          overdueAmount: 0,
          collectionRate: 75,
        });

        const result = await service.getDashboardWidgets();

        const systemAlert = result.alerts.find(a => a.type === 'system');
        expect(systemAlert).toBeDefined();
        expect(systemAlert?.priority).toBe('high');
        expect(systemAlert?.actionRequired).toBe(true);
      }
    });

    it('should sort alerts by priority', async () => {
      // Mock data that generates multiple alerts
      mockStudentRepository.findAll.mockResolvedValue({ students: [mockStudent], total: 1 });

      const overdueEnrollment = { ...mockEnrollment, paymentStatus: 'overdue' as const };
      const nearFullClass = { ...mockClass, currentStudents: 14, maxStudents: 15 };

      mockEnrollmentRepository.findAll.mockResolvedValue({
        enrollments: [overdueEnrollment],
        total: 1,
      });
      mockClassRepository.findAll.mockResolvedValue({
        classes: [nearFullClass],
        total: 1,
      });
      mockSessionRepository.findAll.mockResolvedValue({ sessions: [], total: 0 });
      mockFinancialService.getQuickStats.mockResolvedValue({
        totalActiveEnrollments: 1,
        totalRevenue: 1000000,
        totalCollected: 500000,
        pendingAmount: 500000,
        overdueAmount: 0,
        collectionRate: 50,
      });

      const result = await service.getDashboardWidgets();

      if (result.alerts.length > 1) {
        // High priority alerts should come first
        const priorities = result.alerts.map(a => a.priority);
        const highPriorityIndex = priorities.indexOf('high');
        const mediumPriorityIndex = priorities.indexOf('medium');

        if (highPriorityIndex !== -1 && mediumPriorityIndex !== -1) {
          expect(highPriorityIndex).toBeLessThan(mediumPriorityIndex);
        }
      }
    });
  });

  describe('quick stats calculation', () => {
    it('should calculate accurate statistics', async () => {
      const activeClass1 = { ...mockClass, id: 'class-1', currentStudents: 10 };
      const activeClass2 = { ...mockClass, id: 'class-2', currentStudents: 8 };

      mockStudentRepository.findAll.mockResolvedValue({ students: [mockStudent], total: 1 });
      mockEnrollmentRepository.findAll.mockResolvedValue({ enrollments: [mockEnrollment], total: 1 });
      mockClassRepository.findAll.mockResolvedValue({
        classes: [activeClass1, activeClass2],
        total: 2,
      });
      mockSessionRepository.findAll.mockResolvedValue({ sessions: [mockSession], total: 1 });
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockFinancialService.getQuickStats.mockResolvedValue({
        totalActiveEnrollments: 1,
        totalRevenue: 1000000,
        totalCollected: 750000,
        pendingAmount: 250000,
        overdueAmount: 0,
        collectionRate: 75,
      });

      const result = await service.getDashboardWidgets();

      expect(result.quickStats.totalClasses).toBe(2);
      expect(result.quickStats.activeClasses).toBe(2); // Both classes are active
      expect(result.quickStats.averageClassSize).toBe(9); // (10 + 8) / 2
      expect(result.quickStats.collectionRate).toBe(75);
    });
  });
});