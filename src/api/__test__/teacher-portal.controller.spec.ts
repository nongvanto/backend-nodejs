import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { TeacherPortalController } from '../controllers/teacher-portal.controller';
import { TeacherClassService } from '@application/services/teacher-class.service';
import { GradeManagementService } from '@application/services/grade-management.service';
import { GradeAnalyticsService } from '@application/services/grade-analytics.service';
import { AttendanceService } from '@application/services/attendance.service';
import { HomeworkService } from '@application/services/homework.service';
import { StudentProgressService } from '@application/services/student-progress.service';
import { ResponseService } from '@application/services/response.service';
import { AuthenticatedRequest } from '@application/interfaces/authenticated-request.interface';
import { Class } from '@domain/entities/education/Class';
import { ClassMaterial } from '@domain/entities/education/ClassMaterial';
import { ClassNote } from '@domain/entities/education/ClassNote';

describe('TeacherPortalController', () => {
  let controller: TeacherPortalController;
  let mockTeacherClassService: jest.Mocked<TeacherClassService>;
  let mockGradeManagementService: jest.Mocked<GradeManagementService>;
  let mockGradeAnalyticsService: jest.Mocked<GradeAnalyticsService>;
  let mockAttendanceService: jest.Mocked<AttendanceService>;
  let mockHomeworkService: jest.Mocked<HomeworkService>;
  let mockStudentProgressService: jest.Mocked<StudentProgressService>;
  let mockResponseService: jest.Mocked<ResponseService>;

  const mockAuthRequest = {
    user: { id: 'teacher1', email: 'teacher@example.com', roles: ['teacher'] },
  } as AuthenticatedRequest;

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

  const mockTeacherClassInfo = {
    class: mockClass,
    upcomingSessions: [],
    totalStudents: 25,
    recentNotes: [],
    materialsCount: 3,
  };

  const mockClassNote: ClassNote = {
    id: 'note1',
    classId: 'class1',
    teacherId: 'teacher1',
    title: 'Lesson Summary',
    content: 'Students learned basic algebra',
    noteDate: new Date(),
    type: 'lesson_summary',
    isPrivate: true,
    priority: 'medium',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockClassMaterial: ClassMaterial = {
    id: 'material1',
    classId: 'class1',
    teacherId: 'teacher1',
    title: 'Algebra Worksheet',
    fileName: 'worksheet.pdf',
    originalName: 'Algebra Worksheet.pdf',
    filePath: '/uploads/worksheet.pdf',
    fileSize: 1024,
    mimeType: 'application/pdf',
    uploadDate: new Date(),
    isActive: true,
    category: 'worksheet',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockTeacherService = {
      getAssignedClasses: jest.fn(),
      getClassDetails: jest.fn(),
      getClassRoster: jest.fn(),
      getClassSchedule: jest.fn(),
      getUpcomingSessions: jest.fn(),
      createClassNote: jest.fn(),
      updateClassNote: jest.fn(),
      deleteClassNote: jest.fn(),
      getClassNotes: jest.fn(),
      createClassMaterial: jest.fn(),
      updateClassMaterial: jest.fn(),
      deleteClassMaterial: jest.fn(),
      getClassMaterials: jest.fn(),
      getTeacherMaterials: jest.fn(),
      getTeacherNotes: jest.fn(),
    };

    const mockGradeManagement = {
      createAssessment: jest.fn(),
      updateAssessment: jest.fn(),
      deleteAssessment: jest.fn(),
      getTeacherAssessments: jest.fn(),
      publishAssessment: jest.fn(),
      createGrade: jest.fn(),
      bulkCreateGrades: jest.fn(),
      updateGrade: jest.fn(),
      getAssessmentGrades: jest.fn(),
      getClassGrades: jest.fn(),
      getStudentGrades: jest.fn(),
      excuseGrade: jest.fn(),
      getGradeHistory: jest.fn(),
    };

    const mockGradeAnalytics = {
      getTeacherGradeOverview: jest.fn(),
      getClassPerformanceAnalytics: jest.fn(),
      getStudentPerformanceDetail: jest.fn(),
      getGradeTrends: jest.fn(),
    };

    const mockAttendance = {
      recordAttendance: jest.fn(),
      updateAttendance: jest.fn(),
      bulkRecordAttendance: jest.fn(),
      getSessionAttendance: jest.fn(),
      getStudentAttendanceHistory: jest.fn(),
      getClassAttendanceReport: jest.fn(),
      getAttendanceAlerts: jest.fn(),
      getTeacherAttendanceOverview: jest.fn(),
    };

    const mockHomework = {
      createHomework: jest.fn(),
      updateHomework: jest.fn(),
      deleteHomework: jest.fn(),
      getTeacherHomeworks: jest.fn(),
      getHomeworkOverview: jest.fn(),
      getHomeworkSubmissions: jest.fn(),
      gradeSubmission: jest.fn(),
      bulkGradeSubmissions: jest.fn(),
      getStudentHomeworkProgress: jest.fn(),
      getClassHomeworkProgress: jest.fn(),
      getHomeworkAlerts: jest.fn(),
    };

    const mockStudentProgress = {
      getStudentProgress: jest.fn(),
      getClassProgressOverview: jest.fn(),
      getTeacherDashboard: jest.fn(),
      getProgressAlerts: jest.fn(),
      getStudentTrends: jest.fn(),
      generateProgressReport: jest.fn(),
    };

    const mockResponse = {
      success: jest.fn().mockImplementation((message, data) => ({
        success: true,
        message,
        data
      })),
      error: jest.fn().mockImplementation((message, error) => ({
        success: false,
        message,
        error
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TeacherPortalController],
      providers: [
        { provide: TeacherClassService, useValue: mockTeacherService },
        { provide: GradeManagementService, useValue: mockGradeManagement },
        { provide: GradeAnalyticsService, useValue: mockGradeAnalytics },
        { provide: AttendanceService, useValue: mockAttendance },
        { provide: HomeworkService, useValue: mockHomework },
        { provide: StudentProgressService, useValue: mockStudentProgress },
        { provide: ResponseService, useValue: mockResponse },
      ],
    }).compile();

    controller = module.get<TeacherPortalController>(TeacherPortalController);
    mockTeacherClassService = module.get(TeacherClassService);
    mockGradeManagementService = module.get(GradeManagementService);
    mockGradeAnalyticsService = module.get(GradeAnalyticsService);
    mockAttendanceService = module.get(AttendanceService);
    mockHomeworkService = module.get(HomeworkService);
    mockStudentProgressService = module.get(StudentProgressService);
    mockResponseService = module.get(ResponseService);
  });

  describe('getMyClasses', () => {
    it('should return assigned classes successfully', async () => {
      mockTeacherClassService.getAssignedClasses.mockResolvedValue([mockTeacherClassInfo]);

      const result = await controller.getMyClasses(mockAuthRequest);

      expect(mockTeacherClassService.getAssignedClasses).toHaveBeenCalledWith('teacher1');
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'My classes retrieved successfully',
        [mockTeacherClassInfo]
      );
    });

    it('should handle service errors', async () => {
      const error = new Error('Database error');
      mockTeacherClassService.getAssignedClasses.mockRejectedValue(error);

      const result = await controller.getMyClasses(mockAuthRequest);

      expect(mockResponseService.error).toHaveBeenCalledWith(
        'Failed to retrieve classes',
        'Database error'
      );
    });
  });

  describe('getClassDetails', () => {
    it('should return class details successfully', async () => {
      mockTeacherClassService.getClassDetails.mockResolvedValue(mockClass);

      const result = await controller.getClassDetails('class1', mockAuthRequest);

      expect(mockTeacherClassService.getClassDetails).toHaveBeenCalledWith('class1', 'teacher1');
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'Class details retrieved successfully',
        mockClass
      );
    });

    it('should handle forbidden access', async () => {
      const error = new ForbiddenException('Access denied');
      mockTeacherClassService.getClassDetails.mockRejectedValue(error);

      const result = await controller.getClassDetails('class1', mockAuthRequest);

      expect(mockResponseService.error).toHaveBeenCalledWith(
        'Failed to retrieve class details',
        'Access denied'
      );
    });
  });

  describe('getClassRoster', () => {
    it('should return class roster successfully', async () => {
      const mockRoster = {
        class: mockClass,
        students: [],
        totalEnrolled: 0,
        activeEnrolled: 0,
      };
      mockTeacherClassService.getClassRoster.mockResolvedValue(mockRoster);

      const result = await controller.getClassRoster('class1', mockAuthRequest);

      expect(mockTeacherClassService.getClassRoster).toHaveBeenCalledWith('class1', 'teacher1');
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'Class roster retrieved successfully',
        mockRoster
      );
    });
  });

  describe('getClassSchedule', () => {
    it('should return class schedule successfully', async () => {
      const mockSchedule = [
        {
          id: 'session1',
          classId: 'class1',
          teacherId: 'teacher1',
          sessionDate: new Date('2024-01-15'),
          startTime: '09:00',
          endTime: '10:00',
          room: 'Room A1',
          topic: 'Introduction',
          status: 'scheduled' as const,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      mockTeacherClassService.getClassSchedule.mockResolvedValue(mockSchedule);

      const result = await controller.getClassSchedule(
        'class1',
        mockAuthRequest,
        '2024-01-01',
        '2024-12-31'
      );

      expect(mockTeacherClassService.getClassSchedule).toHaveBeenCalledWith(
        'class1',
        'teacher1',
        new Date('2024-01-01'),
        new Date('2024-12-31')
      );
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'Class schedule retrieved successfully',
        mockSchedule
      );
    });

    it('should handle schedule without date filters', async () => {
      const mockSchedule = [];
      mockTeacherClassService.getClassSchedule.mockResolvedValue(mockSchedule);

      const result = await controller.getClassSchedule('class1', mockAuthRequest, undefined, undefined);

      expect(mockTeacherClassService.getClassSchedule).toHaveBeenCalledWith(
        'class1',
        'teacher1',
        undefined,
        undefined
      );
    });
  });

  describe('createClassNote', () => {
    it('should create class note successfully', async () => {
      const noteData = {
        title: 'Test Note',
        content: 'Test content',
        type: 'lesson_summary' as const,
      };
      mockTeacherClassService.createClassNote.mockResolvedValue(mockClassNote);

      const result = await controller.createClassNote('class1', noteData, mockAuthRequest);

      expect(mockTeacherClassService.createClassNote).toHaveBeenCalledWith('teacher1', {
        ...noteData,
        classId: 'class1',
      });
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'Class note created successfully',
        mockClassNote
      );
    });
  });

  describe('updateClassNote', () => {
    it('should update class note successfully', async () => {
      const updateData = { title: 'Updated Note' };
      const updatedNote = { ...mockClassNote, title: 'Updated Note' };
      mockTeacherClassService.updateClassNote.mockResolvedValue(updatedNote);

      const result = await controller.updateClassNote('note1', updateData, mockAuthRequest);

      expect(mockTeacherClassService.updateClassNote).toHaveBeenCalledWith(
        'note1',
        'teacher1',
        updateData
      );
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'Class note updated successfully',
        updatedNote
      );
    });
  });

  describe('deleteClassNote', () => {
    it('should delete class note successfully', async () => {
      mockTeacherClassService.deleteClassNote.mockResolvedValue();

      const result = await controller.deleteClassNote('note1', mockAuthRequest);

      expect(mockTeacherClassService.deleteClassNote).toHaveBeenCalledWith('note1', 'teacher1');
      expect(mockResponseService.success).toHaveBeenCalledWith('Class note deleted successfully');
    });
  });

  describe('getClassNotes', () => {
    it('should return class notes successfully', async () => {
      mockTeacherClassService.getClassNotes.mockResolvedValue([mockClassNote]);

      const result = await controller.getClassNotes('class1', mockAuthRequest);

      expect(mockTeacherClassService.getClassNotes).toHaveBeenCalledWith('class1', 'teacher1');
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'Class notes retrieved successfully',
        [mockClassNote]
      );
    });
  });

  describe('updateMaterial', () => {
    it('should update class material successfully', async () => {
      const updateData = { title: 'Updated Material' };
      const updatedMaterial = { ...mockClassMaterial, title: 'Updated Material' };
      mockTeacherClassService.updateClassMaterial.mockResolvedValue(updatedMaterial);

      const result = await controller.updateMaterial('material1', updateData, mockAuthRequest);

      expect(mockTeacherClassService.updateClassMaterial).toHaveBeenCalledWith(
        'material1',
        'teacher1',
        updateData
      );
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'Teaching material updated successfully',
        updatedMaterial
      );
    });
  });

  describe('deleteMaterial', () => {
    it('should delete class material successfully', async () => {
      mockTeacherClassService.deleteClassMaterial.mockResolvedValue();

      const result = await controller.deleteMaterial('material1', mockAuthRequest);

      expect(mockTeacherClassService.deleteClassMaterial).toHaveBeenCalledWith('material1', 'teacher1');
      expect(mockResponseService.success).toHaveBeenCalledWith('Teaching material deleted successfully');
    });
  });

  describe('getClassMaterials', () => {
    it('should return class materials successfully', async () => {
      mockTeacherClassService.getClassMaterials.mockResolvedValue([mockClassMaterial]);

      const result = await controller.getClassMaterials('class1', mockAuthRequest);

      expect(mockTeacherClassService.getClassMaterials).toHaveBeenCalledWith('class1', 'teacher1');
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'Class materials retrieved successfully',
        [mockClassMaterial]
      );
    });
  });

  describe('getMyMaterials', () => {
    it('should return teacher materials with filters', async () => {
      const mockMaterials = { materials: [mockClassMaterial], total: 1 };
      mockTeacherClassService.getTeacherMaterials.mockResolvedValue(mockMaterials);

      const result = await controller.getMyMaterials(
        mockAuthRequest,
        'worksheet',
        'math,algebra',
        '1',
        '10'
      );

      expect(mockTeacherClassService.getTeacherMaterials).toHaveBeenCalledWith('teacher1', {
        category: 'worksheet',
        tags: ['math', 'algebra'],
        page: 1,
        limit: 10,
      });
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'My materials retrieved successfully',
        mockMaterials
      );
    });

    it('should handle empty filters', async () => {
      const mockMaterials = { materials: [mockClassMaterial], total: 1 };
      mockTeacherClassService.getTeacherMaterials.mockResolvedValue(mockMaterials);

      const result = await controller.getMyMaterials(
        mockAuthRequest,
        undefined,
        undefined,
        undefined,
        undefined
      );

      expect(mockTeacherClassService.getTeacherMaterials).toHaveBeenCalledWith('teacher1', {
        category: undefined,
        tags: undefined,
        page: undefined,
        limit: undefined,
      });
    });
  });

  describe('getMyNotes', () => {
    it('should return teacher notes with filters', async () => {
      const mockNotes = { notes: [mockClassNote], total: 1 };
      mockTeacherClassService.getTeacherNotes.mockResolvedValue(mockNotes);

      const result = await controller.getMyNotes(
        mockAuthRequest,
        'lesson_summary',
        'high',
        '2024-01-01',
        '2024-12-31',
        '1',
        '10'
      );

      expect(mockTeacherClassService.getTeacherNotes).toHaveBeenCalledWith('teacher1', {
        type: 'lesson_summary',
        priority: 'high',
        dateFrom: new Date('2024-01-01'),
        dateTo: new Date('2024-12-31'),
        page: 1,
        limit: 10,
      });
      expect(mockResponseService.success).toHaveBeenCalledWith(
        'My notes retrieved successfully',
        mockNotes
      );
    });

    it('should handle empty filters', async () => {
      const mockNotes = { notes: [mockClassNote], total: 1 };
      mockTeacherClassService.getTeacherNotes.mockResolvedValue(mockNotes);

      const result = await controller.getMyNotes(
        mockAuthRequest,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined
      );

      expect(mockTeacherClassService.getTeacherNotes).toHaveBeenCalledWith('teacher1', {
        type: undefined,
        priority: undefined,
        dateFrom: undefined,
        dateTo: undefined,
        page: undefined,
        limit: undefined,
      });
    });
  });
});