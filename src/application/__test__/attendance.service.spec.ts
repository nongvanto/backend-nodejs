import { Test, TestingModule } from '@nestjs/testing';
import { AttendanceService } from '../services/attendance.service';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';

describe('AttendanceService', () => {
  let service: AttendanceService;
  let mockAttendanceRepository: any;
  let mockClassRepository: any;
  let mockEnrollmentRepository: any;
  let mockSessionRepository: any;

  const mockTeacherId = 'teacher-123';
  const mockClassId = 'class-123';
  const mockStudentId = 'student-123';
  const mockAttendanceId = 'attendance-123';
  const mockSessionDate = new Date('2024-01-15');

  const mockClass = {
    id: mockClassId,
    teacherId: mockTeacherId,
    name: 'Math 101',
    subject: 'Mathematics',
  };

  const mockAttendance = {
    id: mockAttendanceId,
    studentId: mockStudentId,
    classId: mockClassId,
    sessionDate: mockSessionDate,
    status: 'present',
    recordedBy: mockTeacherId,
    recordedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockEnrollments = [
    { studentId: 'student-1', classId: mockClassId },
    { studentId: 'student-2', classId: mockClassId },
    { studentId: 'student-3', classId: mockClassId },
  ];

  beforeEach(async () => {
    mockAttendanceRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      findByStudentAndClass: jest.fn(),
      findBySessionDate: jest.fn(),
      findAll: jest.fn(),
    };

    mockClassRepository = {
      findById: jest.fn(),
      findByTeacherId: jest.fn(),
    };

    mockEnrollmentRepository = {
      findByClassId: jest.fn(),
    };

    mockSessionRepository = {
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        {
          provide: 'IAttendanceRepository',
          useValue: mockAttendanceRepository,
        },
        {
          provide: 'IClassRepository',
          useValue: mockClassRepository,
        },
        {
          provide: 'IEnrollmentRepository',
          useValue: mockEnrollmentRepository,
        },
        {
          provide: 'IClassSessionRepository',
          useValue: mockSessionRepository,
        },
      ],
    }).compile();

    service = module.get<AttendanceService>(AttendanceService);
  });

  describe('recordAttendance', () => {
    it('should record attendance successfully', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue([]);
      mockAttendanceRepository.create.mockResolvedValue(mockAttendance);

      const result = await service.recordAttendance(
        mockTeacherId,
        mockClassId,
        mockStudentId,
        mockSessionDate,
        'present'
      );

      expect(mockClassRepository.findById).toHaveBeenCalledWith(mockClassId);
      expect(mockAttendanceRepository.findByStudentAndClass).toHaveBeenCalledWith(
        mockStudentId,
        mockClassId
      );
      expect(mockAttendanceRepository.create).toHaveBeenCalled();
      expect(result).toEqual(mockAttendance);
    });

    it('should throw ForbiddenException if teacher does not have access to class', async () => {
      mockClassRepository.findById.mockResolvedValue({
        ...mockClass,
        teacherId: 'other-teacher',
      });

      await expect(
        service.recordAttendance(
          mockTeacherId,
          mockClassId,
          mockStudentId,
          mockSessionDate,
          'present'
        )
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException if attendance already recorded', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue([
        { ...mockAttendance, sessionDate: mockSessionDate }
      ]);

      await expect(
        service.recordAttendance(
          mockTeacherId,
          mockClassId,
          mockStudentId,
          mockSessionDate,
          'present'
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if class not found', async () => {
      mockClassRepository.findById.mockResolvedValue(null);

      await expect(
        service.recordAttendance(
          mockTeacherId,
          mockClassId,
          mockStudentId,
          mockSessionDate,
          'present'
        )
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateAttendance', () => {
    it('should update attendance successfully', async () => {
      mockAttendanceRepository.findById.mockResolvedValue(mockAttendance);
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockAttendanceRepository.update.mockResolvedValue({
        ...mockAttendance,
        status: 'late',
      });

      const result = await service.updateAttendance(
        mockAttendanceId,
        mockTeacherId,
        'late',
        new Date(),
        'Arrived 10 minutes late'
      );

      expect(mockAttendanceRepository.findById).toHaveBeenCalledWith(mockAttendanceId);
      expect(mockAttendanceRepository.update).toHaveBeenCalled();
      expect(result.status).toBe('late');
    });

    it('should throw NotFoundException if attendance record not found', async () => {
      mockAttendanceRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateAttendance(mockAttendanceId, mockTeacherId, 'late')
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('bulkRecordAttendance', () => {
    const bulkData = {
      classId: mockClassId,
      sessionDate: mockSessionDate,
      records: [
        { studentId: 'student-1', studentName: 'Student 1', status: 'present' as const },
        { studentId: 'student-2', studentName: 'Student 2', status: 'absent' as const },
        { studentId: 'student-3', studentName: 'Student 3', status: 'late' as const },
      ],
    };

    it('should create bulk attendance records successfully', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue([]);
      mockAttendanceRepository.create.mockResolvedValue(mockAttendance);

      const result = await service.bulkRecordAttendance(mockTeacherId, bulkData);

      expect(result).toHaveLength(3);
      expect(mockAttendanceRepository.create).toHaveBeenCalledTimes(3);
    });

    it('should update existing records when attendance already exists', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue([
        { ...mockAttendance, sessionDate: mockSessionDate }
      ]);
      mockAttendanceRepository.update.mockResolvedValue(mockAttendance);

      const result = await service.bulkRecordAttendance(mockTeacherId, bulkData);

      expect(result).toHaveLength(3);
      expect(mockAttendanceRepository.update).toHaveBeenCalledTimes(3);
    });
  });

  describe('getSessionAttendance', () => {
    it('should return session attendance info', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockEnrollmentRepository.findByClassId.mockResolvedValue(mockEnrollments);
      mockAttendanceRepository.findBySessionDate.mockResolvedValue([
        { ...mockAttendance, status: 'present' },
        { ...mockAttendance, status: 'absent', studentId: 'student-2' },
        { ...mockAttendance, status: 'late', studentId: 'student-3' },
      ]);

      const result = await service.getSessionAttendance(
        mockClassId,
        mockSessionDate,
        mockTeacherId
      );

      expect(result.totalStudents).toBe(3);
      expect(result.presentCount).toBe(1);
      expect(result.absentCount).toBe(1);
      expect(result.lateCount).toBe(1);
      expect(result.attendanceRate).toBe(66.66666666666666);
      expect(result.records).toHaveLength(3);
    });
  });

  describe('getStudentAttendanceHistory', () => {
    it('should return student attendance history', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      const attendanceHistory = [
        { ...mockAttendance, sessionDate: new Date('2024-01-15') },
        { ...mockAttendance, sessionDate: new Date('2024-01-14') },
        { ...mockAttendance, sessionDate: new Date('2024-01-13') },
      ];
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue(attendanceHistory);

      const result = await service.getStudentAttendanceHistory(
        mockStudentId,
        mockClassId,
        mockTeacherId
      );

      expect(result).toHaveLength(3);
      expect(new Date(result[0].sessionDate).getTime()).toBeGreaterThan(
        new Date(result[1].sessionDate).getTime()
      );
    });

    it('should filter by date range when provided', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      const attendanceHistory = [
        { ...mockAttendance, sessionDate: new Date('2024-01-15') },
        { ...mockAttendance, sessionDate: new Date('2024-01-10') },
        { ...mockAttendance, sessionDate: new Date('2024-01-05') },
      ];
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue(attendanceHistory);

      const result = await service.getStudentAttendanceHistory(
        mockStudentId,
        mockClassId,
        mockTeacherId,
        new Date('2024-01-12'),
        new Date('2024-01-16')
      );

      expect(result).toHaveLength(1);
      expect(result[0].sessionDate).toEqual(new Date('2024-01-15'));
    });
  });

  describe('getClassAttendanceReport', () => {
    it('should return attendance alerts for all students', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockEnrollmentRepository.findByClassId.mockResolvedValue(mockEnrollments);

      const attendanceHistory = [
        { ...mockAttendance, status: 'present' },
        { ...mockAttendance, status: 'absent' },
        { ...mockAttendance, status: 'present' },
      ];
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue(attendanceHistory);

      const result = await service.getClassAttendanceReport(
        mockClassId,
        mockTeacherId
      );

      expect(result).toHaveLength(3);
      expect(result[0]).toHaveProperty('attendanceRate');
      expect(result[0]).toHaveProperty('isAtRisk');
      expect(result[0]).toHaveProperty('consecutiveAbsences');
    });
  });

  describe('getAttendanceAlerts', () => {
    it('should return attendance alerts for teacher classes', async () => {
      mockClassRepository.findByTeacherId.mockResolvedValue([mockClass]);
      mockEnrollmentRepository.findByClassId.mockResolvedValue(mockEnrollments);

      const attendanceHistory = [
        { ...mockAttendance, status: 'absent' },
        { ...mockAttendance, status: 'absent' },
        { ...mockAttendance, status: 'absent' },
      ];
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue(attendanceHistory);

      // Mock the getClassAttendanceReport method
      jest.spyOn(service, 'getClassAttendanceReport').mockResolvedValue([]);

      const result = await service.getAttendanceAlerts(mockTeacherId);

      expect(Array.isArray(result)).toBe(true);
    });

    it('should filter by specific class IDs when provided', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockEnrollmentRepository.findByClassId.mockResolvedValue(mockEnrollments);
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue([]);

      // Mock the getClassAttendanceReport method
      jest.spyOn(service, 'getClassAttendanceReport').mockResolvedValue([]);

      const result = await service.getAttendanceAlerts(mockTeacherId, [mockClassId]);

      expect(mockClassRepository.findById).toHaveBeenCalledWith(mockClassId);
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getTeacherAttendanceOverview', () => {
    it('should return teacher attendance overview', async () => {
      mockClassRepository.findByTeacherId.mockResolvedValue([mockClass]);
      mockEnrollmentRepository.findByClassId.mockResolvedValue(mockEnrollments);
      mockAttendanceRepository.findAll.mockResolvedValue({
        attendances: [{ ...mockAttendance, status: 'absent' }],
        total: 1,
      });
      mockAttendanceRepository.findByStudentAndClass.mockResolvedValue([
        { ...mockAttendance, status: 'present' },
        { ...mockAttendance, status: 'present' },
      ]);

      // Mock the getAttendanceAlerts method
      jest.spyOn(service, 'getAttendanceAlerts').mockResolvedValue([]);

      const result = await service.getTeacherAttendanceOverview(mockTeacherId);

      expect(result).toHaveProperty('totalClasses');
      expect(result).toHaveProperty('totalStudents');
      expect(result).toHaveProperty('overallAttendanceRate');
      expect(result).toHaveProperty('atRiskStudents');
      expect(result).toHaveProperty('recentAbsences');
      expect(result).toHaveProperty('alertsToday');
      expect(typeof result.overallAttendanceRate).toBe('number');
    });
  });
});