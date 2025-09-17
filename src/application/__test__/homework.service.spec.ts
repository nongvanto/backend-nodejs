import { Test, TestingModule } from '@nestjs/testing';
import { HomeworkService } from '../services/homework.service';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';

describe('HomeworkService', () => {
  let service: HomeworkService;
  let mockHomeworkRepository: any;
  let mockSubmissionRepository: any;
  let mockClassRepository: any;
  let mockEnrollmentRepository: any;

  const mockTeacherId = 'teacher-123';
  const mockClassId = 'class-123';
  const mockHomeworkId = 'homework-123';
  const mockSubmissionId = 'submission-123';
  const mockStudentId = 'student-123';

  const mockClass = {
    id: mockClassId,
    teacherId: mockTeacherId,
    name: 'Math 101',
    subject: 'Mathematics',
  };

  const mockHomework = {
    id: mockHomeworkId,
    classId: mockClassId,
    teacherId: mockTeacherId,
    title: 'Algebra Problems',
    description: 'Complete problems 1-10',
    dueDate: new Date('2024-02-01'),
    type: 'exercise',
    maxGrade: 100,
    assignedDate: new Date('2024-01-15'),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSubmission = {
    id: mockSubmissionId,
    homeworkId: mockHomeworkId,
    studentId: mockStudentId,
    status: 'submitted',
    submissionDate: new Date('2024-01-30'),
    grade: 85,
    feedback: 'Good work',
    gradedBy: mockTeacherId,
    gradedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockEnrollments = [
    { studentId: 'student-1', classId: mockClassId },
    { studentId: 'student-2', classId: mockClassId },
    { studentId: 'student-3', classId: mockClassId },
  ];

  beforeEach(async () => {
    mockHomeworkRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByClassId: jest.fn(),
      findByTeacherId: jest.fn(),
    };

    mockSubmissionRepository = {
      findById: jest.fn(),
      update: jest.fn(),
      findByHomeworkId: jest.fn(),
      findByStudentId: jest.fn(),
    };

    mockClassRepository = {
      findById: jest.fn(),
      findByTeacherId: jest.fn(),
    };

    mockEnrollmentRepository = {
      findByClassId: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HomeworkService,
        {
          provide: 'IHomeworkRepository',
          useValue: mockHomeworkRepository,
        },
        {
          provide: 'IHomeworkSubmissionRepository',
          useValue: mockSubmissionRepository,
        },
        {
          provide: 'IClassRepository',
          useValue: mockClassRepository,
        },
        {
          provide: 'IEnrollmentRepository',
          useValue: mockEnrollmentRepository,
        },
      ],
    }).compile();

    service = module.get<HomeworkService>(HomeworkService);
  });

  describe('createHomework', () => {
    const createHomeworkDto = {
      classId: mockClassId,
      title: 'Test Homework',
      description: 'Test Description',
      dueDate: new Date('2024-02-01'),
      type: 'exercise' as const,
      maxGrade: 100,
    };

    it('should create homework successfully', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockHomeworkRepository.create.mockResolvedValue(mockHomework);

      const result = await service.createHomework(mockTeacherId, createHomeworkDto);

      expect(mockClassRepository.findById).toHaveBeenCalledWith(mockClassId);
      expect(mockHomeworkRepository.create).toHaveBeenCalled();
      expect(result).toEqual(mockHomework);
    });

    it('should throw ForbiddenException if teacher does not have access to class', async () => {
      mockClassRepository.findById.mockResolvedValue({
        ...mockClass,
        teacherId: 'other-teacher',
      });

      await expect(
        service.createHomework(mockTeacherId, createHomeworkDto)
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if class not found', async () => {
      mockClassRepository.findById.mockResolvedValue(null);

      await expect(
        service.createHomework(mockTeacherId, createHomeworkDto)
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateHomework', () => {
    const updateData = {
      title: 'Updated Homework',
      description: 'Updated Description',
      maxGrade: 90,
    };

    it('should update homework successfully', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.findByHomeworkId.mockResolvedValue([]);
      mockHomeworkRepository.update.mockResolvedValue({
        ...mockHomework,
        ...updateData,
      });

      const result = await service.updateHomework(
        mockHomeworkId,
        mockTeacherId,
        updateData
      );

      expect(mockHomeworkRepository.findById).toHaveBeenCalledWith(mockHomeworkId);
      expect(mockHomeworkRepository.update).toHaveBeenCalled();
      expect(result.title).toBe(updateData.title);
    });

    it('should throw NotFoundException if homework not found', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateHomework(mockHomeworkId, mockTeacherId, updateData)
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if teacher does not own homework', async () => {
      mockHomeworkRepository.findById.mockResolvedValue({
        ...mockHomework,
        teacherId: 'other-teacher',
      });

      await expect(
        service.updateHomework(mockHomeworkId, mockTeacherId, updateData)
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when changing due date with existing submissions', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.findByHomeworkId.mockResolvedValue([mockSubmission]);

      const updateWithDueDate = {
        ...updateData,
        dueDate: new Date('2024-02-15'),
      };

      await expect(
        service.updateHomework(mockHomeworkId, mockTeacherId, updateWithDueDate)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteHomework', () => {
    it('should delete homework successfully', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.findByHomeworkId.mockResolvedValue([]);
      mockHomeworkRepository.delete.mockResolvedValue(undefined);

      await service.deleteHomework(mockHomeworkId, mockTeacherId);

      expect(mockHomeworkRepository.findById).toHaveBeenCalledWith(mockHomeworkId);
      expect(mockHomeworkRepository.delete).toHaveBeenCalledWith(mockHomeworkId);
    });

    it('should throw BadRequestException when deleting homework with submissions', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.findByHomeworkId.mockResolvedValue([mockSubmission]);

      await expect(
        service.deleteHomework(mockHomeworkId, mockTeacherId)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ForbiddenException if teacher does not own homework', async () => {
      mockHomeworkRepository.findById.mockResolvedValue({
        ...mockHomework,
        teacherId: 'other-teacher',
      });

      await expect(
        service.deleteHomework(mockHomeworkId, mockTeacherId)
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getTeacherHomeworks', () => {
    it('should return homeworks for specific class', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockHomeworkRepository.findByClassId.mockResolvedValue([mockHomework]);

      const result = await service.getTeacherHomeworks(mockTeacherId, mockClassId);

      expect(mockClassRepository.findById).toHaveBeenCalledWith(mockClassId);
      expect(mockHomeworkRepository.findByClassId).toHaveBeenCalledWith(mockClassId);
      expect(result).toEqual([mockHomework]);
    });

    it('should return all teacher homeworks when no class specified', async () => {
      mockHomeworkRepository.findByTeacherId.mockResolvedValue([mockHomework]);

      const result = await service.getTeacherHomeworks(mockTeacherId);

      expect(mockHomeworkRepository.findByTeacherId).toHaveBeenCalledWith(mockTeacherId);
      expect(result).toEqual([mockHomework]);
    });
  });

  describe('getHomeworkOverview', () => {
    it('should return homework overview with statistics', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.findByHomeworkId.mockResolvedValue([
        { ...mockSubmission, status: 'graded', grade: 85 },
        { ...mockSubmission, status: 'submitted', grade: null },
        { ...mockSubmission, status: 'late', grade: 75 },
      ]);
      mockEnrollmentRepository.findByClassId.mockResolvedValue(mockEnrollments);

      const result = await service.getHomeworkOverview(mockHomeworkId, mockTeacherId);

      expect(result.homework).toEqual(mockHomework);
      expect(result.totalStudents).toBe(3);
      expect(result.submittedCount).toBe(3);
      expect(result.gradedCount).toBe(1);
      expect(result.pendingCount).toBe(1);
      expect(result.lateCount).toBe(1);
      expect(result.submissionRate).toBe(100);
      expect(result.averageGrade).toBe(80);
      expect(typeof result.isOverdue).toBe('boolean');
      expect(typeof result.daysUntilDue).toBe('number');
    });

    it('should throw ForbiddenException if teacher does not own homework', async () => {
      mockHomeworkRepository.findById.mockResolvedValue({
        ...mockHomework,
        teacherId: 'other-teacher',
      });

      await expect(
        service.getHomeworkOverview(mockHomeworkId, mockTeacherId)
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getHomeworkSubmissions', () => {
    it('should return homework submissions with details', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.findByHomeworkId.mockResolvedValue([
        { ...mockSubmission, submissionDate: new Date('2024-01-30') },
        { ...mockSubmission, submissionDate: new Date('2024-02-02'), status: 'late' },
      ]);

      const result = await service.getHomeworkSubmissions(mockHomeworkId, mockTeacherId);

      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('submission');
      expect(result[0]).toHaveProperty('homework');
      expect(result[0]).toHaveProperty('studentName');
      expect(result[0]).toHaveProperty('isLate');
      expect(result[0]).toHaveProperty('canGrade');
      expect(result[1].isLate).toBe(true);
      expect(result[1]).toHaveProperty('daysLate');
    });
  });

  describe('gradeSubmission', () => {
    it('should grade submission successfully', async () => {
      mockSubmissionRepository.findById.mockResolvedValue(mockSubmission);
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.update.mockResolvedValue({
        ...mockSubmission,
        grade: 90,
        feedback: 'Excellent work',
        status: 'graded',
      });

      const result = await service.gradeSubmission(
        mockSubmissionId,
        mockTeacherId,
        90,
        'Excellent work'
      );

      expect(mockSubmissionRepository.findById).toHaveBeenCalledWith(mockSubmissionId);
      expect(mockSubmissionRepository.update).toHaveBeenCalled();
      expect(result.grade).toBe(90);
      expect(result.status).toBe('graded');
    });

    it('should throw BadRequestException for invalid grade', async () => {
      mockSubmissionRepository.findById.mockResolvedValue(mockSubmission);
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);

      await expect(
        service.gradeSubmission(mockSubmissionId, mockTeacherId, 150)
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.gradeSubmission(mockSubmissionId, mockTeacherId, -10)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ForbiddenException if teacher does not own homework', async () => {
      mockSubmissionRepository.findById.mockResolvedValue(mockSubmission);
      mockHomeworkRepository.findById.mockResolvedValue({
        ...mockHomework,
        teacherId: 'other-teacher',
      });

      await expect(
        service.gradeSubmission(mockSubmissionId, mockTeacherId, 90)
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('bulkGradeSubmissions', () => {
    const grades = [
      { submissionId: 'sub-1', grade: 85, feedback: 'Good work' },
      { submissionId: 'sub-2', grade: 92, feedback: 'Excellent' },
      { submissionId: 'sub-3', grade: 78 },
    ];

    it('should grade multiple submissions successfully', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.findById.mockResolvedValue({
        ...mockSubmission,
        homeworkId: mockHomeworkId,
      });
      mockSubmissionRepository.update.mockResolvedValue(mockSubmission);

      const result = await service.bulkGradeSubmissions(
        mockHomeworkId,
        mockTeacherId,
        grades
      );

      expect(result).toHaveLength(3);
      expect(mockSubmissionRepository.update).toHaveBeenCalledTimes(3);
    });

    it('should skip invalid submissions and grades', async () => {
      mockHomeworkRepository.findById.mockResolvedValue(mockHomework);
      mockSubmissionRepository.findById
        .mockResolvedValueOnce({ ...mockSubmission, homeworkId: mockHomeworkId })
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ ...mockSubmission, homeworkId: 'other-homework' });

      const result = await service.bulkGradeSubmissions(
        mockHomeworkId,
        mockTeacherId,
        grades
      );

      expect(result).toHaveLength(1);
      expect(mockSubmissionRepository.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('getStudentHomeworkProgress', () => {
    it('should return student homework progress', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockHomeworkRepository.findByClassId.mockResolvedValue([mockHomework]);
      mockSubmissionRepository.findByStudentId.mockResolvedValue([
        { ...mockSubmission, grade: 85, status: 'graded', submissionDate: new Date('2024-01-30') },
        { ...mockSubmission, grade: null, status: 'late', submissionDate: new Date('2024-02-02') },
      ]);

      const result = await service.getStudentHomeworkProgress(
        mockStudentId,
        mockClassId,
        mockTeacherId
      );

      expect(result.studentId).toBe(mockStudentId);
      expect(result.totalHomeworks).toBe(1);
      expect(result.submittedCount).toBe(2);
      expect(result.gradedCount).toBe(1);
      expect(result.lateSubmissions).toBe(1);
      expect(result.averageGrade).toBe(85);
      expect(typeof result.submissionRate).toBe('number');
      expect(typeof result.currentStreak).toBe('number');
      expect(typeof result.isAtRisk).toBe('boolean');
      expect(Array.isArray(result.recentSubmissions)).toBe(true);
    });
  });

  describe('getClassHomeworkProgress', () => {
    it('should return homework progress for all students in class', async () => {
      mockClassRepository.findById.mockResolvedValue(mockClass);
      mockEnrollmentRepository.findByClassId.mockResolvedValue(mockEnrollments);
      mockHomeworkRepository.findByClassId.mockResolvedValue([mockHomework]);
      mockSubmissionRepository.findByStudentId.mockResolvedValue([]);

      const result = await service.getClassHomeworkProgress(mockClassId, mockTeacherId);

      expect(result).toHaveLength(3);
      expect(result[0]).toHaveProperty('studentId');
      expect(result[0]).toHaveProperty('submissionRate');
      expect(result[0]).toHaveProperty('isAtRisk');
    });
  });

  describe('getHomeworkAlerts', () => {
    it('should return homework alerts for teacher', async () => {
      const overdueHomework = { ...mockHomework, id: 'overdue-hw', dueDate: new Date(Date.now() - 86400000), isActive: true };
      const upcomingHomework = { ...mockHomework, id: 'upcoming-hw', dueDate: new Date(Date.now() + 86400000), isActive: true };

      mockHomeworkRepository.findByTeacherId.mockResolvedValue([
        overdueHomework,
        upcomingHomework,
      ]);

      // Mock different responses for different homework IDs
      mockHomeworkRepository.findById
        .mockResolvedValueOnce(overdueHomework)
        .mockResolvedValueOnce(upcomingHomework);

      mockSubmissionRepository.findByHomeworkId.mockResolvedValue([
        { ...mockSubmission, status: 'submitted' },
      ]);
      mockEnrollmentRepository.findByClassId.mockResolvedValue(mockEnrollments);
      mockClassRepository.findByTeacherId.mockResolvedValue([mockClass]);

      // Need to properly mock the getClassHomeworkProgress method
      jest.spyOn(service, 'getClassHomeworkProgress').mockResolvedValue([]);

      const result = await service.getHomeworkAlerts(mockTeacherId);

      expect(result).toHaveProperty('overdueHomeworks');
      expect(result).toHaveProperty('atRiskStudents');
      expect(result).toHaveProperty('pendingGrading');
      expect(result).toHaveProperty('upcomingDueDates');
      expect(Array.isArray(result.overdueHomeworks)).toBe(true);
      expect(Array.isArray(result.atRiskStudents)).toBe(true);
      expect(Array.isArray(result.upcomingDueDates)).toBe(true);
      expect(typeof result.pendingGrading).toBe('number');
    });
  });
});