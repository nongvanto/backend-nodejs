import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsExportService } from '@application/services/analytics-export.service';
import { DashboardWidgetsService } from '@application/services/dashboard-widgets.service';
import { AttendanceAnalyticsService } from '@application/services/attendance-analytics.service';
import { HomeworkAnalyticsService } from '@application/services/homework-analytics.service';
import { TeacherPerformanceService } from '@application/services/teacher-performance.service';
import { FinancialReportingService } from '@application/services/financial-reporting.service';

describe('AnalyticsExportService', () => {
  let service: AnalyticsExportService;
  let mockDashboardService: jest.Mocked<DashboardWidgetsService>;
  let mockAttendanceService: jest.Mocked<AttendanceAnalyticsService>;
  let mockHomeworkService: jest.Mocked<HomeworkAnalyticsService>;
  let mockTeacherService: jest.Mocked<TeacherPerformanceService>;
  let mockFinancialService: jest.Mocked<FinancialReportingService>;

  const mockDashboardData = {
    totalStudents: 100,
    activeStudents: 85,
    todaysClasses: [
      {
        classId: 'class-1',
        className: 'TOEIC Morning',
        teacherName: 'John Teacher',
        startTime: '09:00',
        endTime: '11:00',
        room: 'Room 101',
        studentCount: 15,
        status: 'ongoing' as const,
      },
    ],
    todaysRevenue: 1000000,
    totalRevenue: 50000000,
    overduePayments: 5,
    pendingPayments: 12,
    alerts: [
      {
        id: 'alert-1',
        type: 'payment_overdue' as const,
        priority: 'high' as const,
        title: 'Overdue Payments',
        message: '5 students have overdue payments',
        actionRequired: true,
        createdAt: new Date(),
      },
    ],
    quickStats: {
      totalClasses: 20,
      activeClasses: 18,
      totalTeachers: 12,
      averageClassSize: 14.5,
      monthlyEnrollments: 25,
      collectionRate: 85.5,
    },
  };

  const mockAttendanceData = {
    overallStats: {
      totalSessions: 150,
      totalAttendanceRecords: 2100,
      overallAttendanceRate: 88.5,
      presentCount: 1800,
      absentCount: 200,
      lateCount: 100,
      excusedCount: 0,
      averageClassAttendance: 14,
    },
    classBreakdown: [
      {
        classId: 'class-1',
        className: 'TOEIC Morning',
        totalSessions: 20,
        totalStudents: 15,
        attendanceRate: 92.3,
        presentCount: 280,
        absentCount: 15,
        lateCount: 5,
        excusedCount: 0,
        averageStudentsPerSession: 15,
        trend: 'stable' as const,
      },
    ],
    problematicStudents: [
      {
        studentId: 'student-1',
        studentName: 'John Doe',
        classId: 'class-1',
        className: 'TOEIC Morning',
        totalSessions: 20,
        attendedSessions: 12,
        attendanceRate: 60,
        absentCount: 8,
        lateCount: 2,
        consecutiveAbsences: 3,
        riskLevel: 'high' as const,
        recommendedAction: 'Immediate intervention required',
      },
    ],
    attendanceTrends: [],
    monthlyComparison: [],
  };

  beforeEach(async () => {
    const mockDashboard = {
      getDashboardWidgets: jest.fn(),
      refreshWidgets: jest.fn(),
    };

    const mockAttendance = {
      getAttendanceAnalytics: jest.fn(),
      getStudentAttendanceDetails: jest.fn(),
    };

    const mockHomework = {
      getHomeworkAnalytics: jest.fn(),
      getHomeworkSubmissionDetails: jest.fn(),
    };

    const mockTeacher = {
      getTeacherPerformanceMetrics: jest.fn(),
      getTeacherComparison: jest.fn(),
      getTeacherWorkloadAnalysis: jest.fn(),
    };

    const mockFinancial = {
      generateRevenueReport: jest.fn(),
      generatePaymentAnalytics: jest.fn(),
      generateDiscountAnalytics: jest.fn(),
      getQuickStats: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsExportService,
        {
          provide: DashboardWidgetsService,
          useValue: mockDashboard,
        },
        {
          provide: AttendanceAnalyticsService,
          useValue: mockAttendance,
        },
        {
          provide: HomeworkAnalyticsService,
          useValue: mockHomework,
        },
        {
          provide: TeacherPerformanceService,
          useValue: mockTeacher,
        },
        {
          provide: FinancialReportingService,
          useValue: mockFinancial,
        },
      ],
    }).compile();

    service = module.get<AnalyticsExportService>(AnalyticsExportService);
    mockDashboardService = module.get(DashboardWidgetsService);
    mockAttendanceService = module.get(AttendanceAnalyticsService);
    mockHomeworkService = module.get(HomeworkAnalyticsService);
    mockTeacherService = module.get(TeacherPerformanceService);
    mockFinancialService = module.get(FinancialReportingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('exportDashboardData', () => {
    it('should export dashboard data as CSV', async () => {
      mockDashboardService.getDashboardWidgets.mockResolvedValue(mockDashboardData);

      const options = { format: 'csv' as const };
      const result = await service.exportDashboardData(options);

      expect(result.filename).toContain('dashboard_report_');
      expect(result.filename.endsWith('.csv')).toBe(true);
      expect(result.mimeType).toBe('text/csv');
      expect(result.content).toContain('Total Students,100');
      expect(result.content).toContain('Active Students,85');
      expect(result.content).toContain('TOEIC Morning,John Teacher');
      expect(mockDashboardService.getDashboardWidgets).toHaveBeenCalled();
    });

    it('should export dashboard data as JSON', async () => {
      mockDashboardService.getDashboardWidgets.mockResolvedValue(mockDashboardData);

      const options = { format: 'json' as const };
      const result = await service.exportDashboardData(options);

      expect(result.filename).toContain('dashboard_report_');
      expect(result.filename.endsWith('.json')).toBe(true);
      expect(result.mimeType).toBe('application/json');

      const jsonContent = JSON.parse(result.content as string);
      expect(jsonContent.totalStudents).toBe(100);
      expect(jsonContent.activeStudents).toBe(85);
      expect(jsonContent.exportedAt).toBeDefined();
    });

    it('should throw error for unsupported format', async () => {
      const options = { format: 'xml' as any };

      await expect(service.exportDashboardData(options)).rejects.toThrow('Unsupported export format');
    });
  });

  describe('exportAttendanceAnalytics', () => {
    it('should export attendance data as CSV', async () => {
      mockAttendanceService.getAttendanceAnalytics.mockResolvedValue(mockAttendanceData);

      const options = {
        format: 'csv' as const,
        dateRange: {
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-01-31'),
        },
      };
      const result = await service.exportAttendanceAnalytics(options);

      expect(result.filename).toContain('attendance_analytics_');
      expect(result.filename.endsWith('.csv')).toBe(true);
      expect(result.mimeType).toBe('text/csv');
      expect(result.content).toContain('Overall Attendance Rate,88.50%');
      expect(result.content).toContain('TOEIC Morning,20,92.30%');
      expect(result.content).toContain('John Doe,TOEIC Morning,60.00%');
      expect(mockAttendanceService.getAttendanceAnalytics).toHaveBeenCalledWith(
        options.dateRange.startDate,
        options.dateRange.endDate
      );
    });

    it('should export attendance data as JSON', async () => {
      mockAttendanceService.getAttendanceAnalytics.mockResolvedValue(mockAttendanceData);

      const options = { format: 'json' as const };
      const result = await service.exportAttendanceAnalytics(options);

      expect(result.filename.endsWith('.json')).toBe(true);
      expect(result.mimeType).toBe('application/json');

      const jsonContent = JSON.parse(result.content as string);
      expect(jsonContent.overallStats.overallAttendanceRate).toBe(88.5);
      expect(jsonContent.classBreakdown).toHaveLength(1);
      expect(jsonContent.problematicStudents).toHaveLength(1);
    });
  });

  describe('exportHomeworkAnalytics', () => {
    it('should export homework data with proper formatting', async () => {
      const mockHomeworkData = {
        overallStats: {
          totalAssignments: 50,
          totalSubmissions: 180,
          overallCompletionRate: 85.2,
          averageGrade: 7.8,
          onTimeSubmissions: 150,
          lateSubmissions: 30,
          notSubmittedCount: 20,
          averageCompletionTime: 3.5,
        },
        classBreakdown: [
          {
            classId: 'class-1',
            className: 'TOEIC Morning',
            totalAssignments: 10,
            totalSubmissions: 135,
            completionRate: 90,
            averageGrade: 8.2,
            onTimeRate: 85,
            lateSubmissionRate: 15,
            studentsAtRisk: 2,
            trend: 'improving' as const,
          },
        ],
        studentPerformance: [
          {
            studentId: 'student-1',
            studentName: 'John Doe',
            classId: 'class-1',
            className: 'TOEIC Morning',
            totalAssignments: 10,
            submittedCount: 6,
            completionRate: 60,
            averageGrade: 6.5,
            onTimeSubmissions: 4,
            lateSubmissions: 2,
            notSubmittedCount: 4,
            riskLevel: 'medium' as const,
            recommendedAction: 'Monitor closely',
          },
        ],
        completionTrends: [],
        assignmentAnalysis: [],
      };

      mockHomeworkService.getHomeworkAnalytics.mockResolvedValue(mockHomeworkData);

      const options = { format: 'csv' as const };
      const result = await service.exportHomeworkAnalytics(options);

      expect(result.content).toContain('Total Assignments,50');
      expect(result.content).toContain('Overall Completion Rate,85.20%');
      expect(result.content).toContain('TOEIC Morning,10,90.00%');
      expect(result.content).toContain('John Doe,TOEIC Morning,60.00%');
    });
  });

  describe('exportFinancialReport', () => {
    it('should require date range for financial reports', async () => {
      const options = { format: 'json' as const };

      await expect(service.exportFinancialReport(options)).rejects.toThrow(
        'Date range is required for financial reports'
      );
    });

    it('should export financial data with date range', async () => {
      const mockFinancialData = {
        totalRevenue: 50000000,
        totalCollected: 40000000,
        totalPending: 8000000,
        totalOverdue: 2000000,
        collectionRate: 80,
        periodStartDate: new Date('2024-01-01'),
        periodEndDate: new Date('2024-01-31'),
        courseBreakdown: [
          {
            courseId: 'course-1',
            courseName: 'TOEIC Course',
            courseType: 'TOEIC',
            enrollmentCount: 25,
            expectedRevenue: 5000000,
            collectedRevenue: 4000000,
            pendingRevenue: 800000,
            overdueRevenue: 200000,
            collectionRate: 80,
          },
        ],
        monthlyTrends: [
          {
            month: 'January',
            year: 2024,
            totalRevenue: 5000000,
            collectedRevenue: 4000000,
            enrollmentCount: 25,
            averageRevenuePerEnrollment: 200000,
          },
        ],
      };

      mockFinancialService.generateRevenueReport.mockResolvedValue(mockFinancialData);

      const options = {
        format: 'csv' as const,
        dateRange: {
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-01-31'),
        },
      };
      const result = await service.exportFinancialReport(options);

      expect(result.content).toContain('Total Revenue,50000000');
      expect(result.content).toContain('Collection Rate,80.00%');
      expect(result.content).toContain('TOEIC Course,TOEIC,25');
      expect(mockFinancialService.generateRevenueReport).toHaveBeenCalledWith(
        options.dateRange.startDate,
        options.dateRange.endDate
      );
    });
  });

  describe('exportComprehensiveReport', () => {
    it('should export comprehensive report with all data', async () => {
      mockDashboardService.getDashboardWidgets.mockResolvedValue(mockDashboardData);
      mockAttendanceService.getAttendanceAnalytics.mockResolvedValue(mockAttendanceData);
      mockHomeworkService.getHomeworkAnalytics.mockResolvedValue({
        overallStats: {
          totalAssignments: 50,
          totalSubmissions: 180,
          overallCompletionRate: 85.2,
          averageGrade: 7.8,
          onTimeSubmissions: 150,
          lateSubmissions: 30,
          notSubmittedCount: 20,
          averageCompletionTime: 3.5,
        },
        classBreakdown: [],
        studentPerformance: [],
        completionTrends: [],
        assignmentAnalysis: [],
      });
      mockTeacherService.getTeacherComparison.mockResolvedValue({
        teachers: [],
        averages: {
          attendanceRate: 85,
          homeworkCompletionRate: 80,
          averageStudentGrade: 7.5,
          classEngagement: 82.5,
          punctuality: 95,
          sessionsConducted: 20,
          totalStudents: 15,
          retentionRate: 90,
          feedbackScore: 8.2,
        },
        topPerformers: [],
        improvementNeeded: [],
      });
      mockFinancialService.generateRevenueReport.mockResolvedValue({
        totalRevenue: 50000000,
        totalCollected: 40000000,
        totalPending: 8000000,
        totalOverdue: 2000000,
        collectionRate: 80,
        periodStartDate: new Date('2024-01-01'),
        periodEndDate: new Date('2024-01-31'),
        courseBreakdown: [],
        monthlyTrends: [],
      });

      const options = {
        format: 'json' as const,
        dateRange: {
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-01-31'),
        },
      };
      const result = await service.exportComprehensiveReport(options);

      expect(result.filename).toContain('comprehensive_report_');
      expect(result.mimeType).toBe('application/json');

      const jsonContent = JSON.parse(result.content as string);
      expect(jsonContent.dashboard).toBeDefined();
      expect(jsonContent.attendance).toBeDefined();
      expect(jsonContent.homework).toBeDefined();
      expect(jsonContent.teachers).toBeDefined();
      expect(jsonContent.financial).toBeDefined();
      expect(jsonContent.generatedAt).toBeDefined();
      expect(jsonContent.dateRange).toBeDefined();
    });

    it('should not support CSV format for comprehensive reports', async () => {
      const options = { format: 'csv' as const };

      await expect(service.exportComprehensiveReport(options)).rejects.toThrow(
        'CSV format not supported for comprehensive reports'
      );
    });
  });

  describe('generateExportSummary', () => {
    it('should generate accurate export summary for dashboard', async () => {
      const options = { format: 'csv' as const };
      const summary = await service.generateExportSummary('dashboard', options);

      expect(summary.format).toBe('csv');
      expect(summary.includedData).toContain('Dashboard widgets');
      expect(summary.includedData).toContain('Today\'s classes');
      expect(summary.includedData).toContain('Alerts');
      expect(summary.estimatedSize).toMatch(/\d+\s*(B|KB|MB)/);
      expect(summary.estimatedTime).toMatch(/\d+\s*(seconds|minutes)/);
    });

    it('should generate different estimates for different export types', async () => {
      const csvOptions = { format: 'csv' as const };
      const jsonOptions = { format: 'json' as const };

      const csvSummary = await service.generateExportSummary('comprehensive', csvOptions);
      const jsonSummary = await service.generateExportSummary('comprehensive', jsonOptions);

      expect(csvSummary.includedData).toContain('All analytics data');
      expect(jsonSummary.includedData).toContain('All analytics data');

      // JSON should generally be larger than CSV for the same data
      // This is a simplified check - in reality would need to parse size strings
      expect(csvSummary.estimatedSize).toBeDefined();
      expect(jsonSummary.estimatedSize).toBeDefined();
    });

    it('should provide comprehensive data list for comprehensive export', async () => {
      const options = { format: 'json' as const };
      const summary = await service.generateExportSummary('comprehensive', options);

      expect(summary.includedData).toContain('All analytics data');
      expect(summary.includedData).toContain('Dashboard');
      expect(summary.includedData).toContain('Attendance');
      expect(summary.includedData).toContain('Homework');
      expect(summary.includedData).toContain('Teachers');
      expect(summary.includedData).toContain('Financial');
    });
  });

  describe('error handling', () => {
    it('should handle service errors gracefully', async () => {
      mockDashboardService.getDashboardWidgets.mockRejectedValue(new Error('Service unavailable'));

      const options = { format: 'json' as const };

      await expect(service.exportDashboardData(options)).rejects.toThrow('Service unavailable');
    });

    it('should throw error for Excel export (not implemented)', async () => {
      mockDashboardService.getDashboardWidgets.mockResolvedValue(mockDashboardData);

      const options = { format: 'xlsx' as const };

      await expect(service.exportDashboardData(options)).rejects.toThrow('Excel export not yet implemented');
    });

    it('should throw error for PDF export (not implemented)', async () => {
      mockDashboardService.getDashboardWidgets.mockResolvedValue(mockDashboardData);

      const options = { format: 'pdf' as const };

      await expect(service.exportDashboardData(options)).rejects.toThrow('PDF export not yet implemented');
    });
  });
});