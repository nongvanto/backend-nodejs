import {
  Controller,
  Get,
  Post,
  Query,
  Param,
  Body,
  UseGuards,
  HttpStatus,
  ParseIntPipe,
  ValidationPipe,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ManagerPortalGuard } from '@application/auth/guards/manager-portal.guard';
import { ResponseService } from '@application/services/response.service';
import { DashboardWidgetsService } from '@application/services/dashboard-widgets.service';
import { AttendanceAnalyticsService } from '@application/services/attendance-analytics.service';
import { HomeworkAnalyticsService } from '@application/services/homework-analytics.service';
import { TeacherPerformanceService } from '@application/services/teacher-performance.service';
import { AnalyticsExportService, ExportOptions } from '@application/services/analytics-export.service';
import { Response } from 'express';

@ApiTags('Analytics Dashboard')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), ManagerPortalGuard)
@Controller('v1/analytics')
export class AnalyticsController {
  constructor(
    private readonly dashboardService: DashboardWidgetsService,
    private readonly attendanceService: AttendanceAnalyticsService,
    private readonly homeworkService: HomeworkAnalyticsService,
    private readonly teacherService: TeacherPerformanceService,
    private readonly exportService: AnalyticsExportService,
    private readonly responseService: ResponseService,
  ) {}

  // Dashboard Widgets
  @Get('dashboard')
  @ApiOperation({ summary: 'Get real-time dashboard widgets' })
  @ApiResponse({ status: 200, description: 'Dashboard widgets returned successfully' })
  async getDashboardWidgets() {
    const widgets = await this.dashboardService.getDashboardWidgets();
    return this.responseService.success('Dashboard widgets retrieved successfully', widgets);
  }

  @Post('dashboard/refresh')
  @ApiOperation({ summary: 'Force refresh dashboard widgets' })
  @ApiResponse({ status: 200, description: 'Dashboard widgets refreshed successfully' })
  async refreshDashboardWidgets() {
    const widgets = await this.dashboardService.refreshWidgets();
    return this.responseService.success('Dashboard widgets refreshed successfully', widgets);
  }

  // Attendance Analytics
  @Get('attendance')
  @ApiOperation({ summary: 'Get attendance analytics' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Attendance analytics returned successfully' })
  async getAttendanceAnalytics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const analytics = await this.attendanceService.getAttendanceAnalytics(start, end);
    return this.responseService.success('Attendance analytics retrieved successfully', analytics);
  }

  @Get('attendance/student/:studentId')
  @ApiOperation({ summary: 'Get student attendance details' })
  @ApiQuery({ name: 'classId', required: false, type: String, description: 'Filter by class ID' })
  @ApiResponse({ status: 200, description: 'Student attendance details returned successfully' })
  @ApiResponse({ status: 404, description: 'Student not found' })
  async getStudentAttendanceDetails(
    @Param('studentId') studentId: string,
    @Query('classId') classId?: string,
  ) {
    const details = await this.attendanceService.getStudentAttendanceDetails(studentId, classId);
    return this.responseService.success('Student attendance details retrieved successfully', details);
  }

  // Homework Analytics
  @Get('homework')
  @ApiOperation({ summary: 'Get homework completion analytics' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Homework analytics returned successfully' })
  async getHomeworkAnalytics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const analytics = await this.homeworkService.getHomeworkAnalytics(start, end);
    return this.responseService.success('Homework analytics retrieved successfully', analytics);
  }

  @Get('homework/:homeworkId/submissions')
  @ApiOperation({ summary: 'Get homework submission details' })
  @ApiResponse({ status: 200, description: 'Homework submission details returned successfully' })
  @ApiResponse({ status: 404, description: 'Homework not found' })
  async getHomeworkSubmissionDetails(@Param('homeworkId') homeworkId: string) {
    const details = await this.homeworkService.getHomeworkSubmissionDetails(homeworkId);
    return this.responseService.success('Homework submission details retrieved successfully', details);
  }

  // Teacher Performance
  @Get('teachers/performance/:teacherId')
  @ApiOperation({ summary: 'Get teacher performance metrics' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Teacher performance metrics returned successfully' })
  async getTeacherPerformanceMetrics(
    @Param('teacherId') teacherId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const metrics = await this.teacherService.getTeacherPerformanceMetrics(teacherId, start, end);
    return this.responseService.success('Teacher performance metrics retrieved successfully', metrics);
  }

  @Get('teachers/comparison')
  @ApiOperation({ summary: 'Get teacher performance comparison' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Teacher comparison data returned successfully' })
  async getTeacherComparison(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const comparison = await this.teacherService.getTeacherComparison(start, end);
    return this.responseService.success('Teacher comparison data retrieved successfully', comparison);
  }

  @Get('teachers/workload/:teacherId')
  @ApiOperation({ summary: 'Get teacher workload analysis' })
  @ApiResponse({ status: 200, description: 'Teacher workload analysis returned successfully' })
  async getTeacherWorkloadAnalysis(@Param('teacherId') teacherId: string) {
    const analysis = await this.teacherService.getTeacherWorkloadAnalysis(teacherId);
    return this.responseService.success('Teacher workload analysis retrieved successfully', analysis);
  }

  // Export Functionality
  @Post('export/dashboard')
  @ApiOperation({ summary: 'Export dashboard data' })
  @ApiResponse({ status: 200, description: 'Dashboard data exported successfully' })
  async exportDashboardData(
    @Body(ValidationPipe) exportOptions: ExportOptions,
    @Res() res: Response,
  ) {
    const exportResult = await this.exportService.exportDashboardData(exportOptions);

    res.setHeader('Content-Type', exportResult.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
    res.setHeader('Content-Length', exportResult.size);

    return res.send(exportResult.content);
  }

  @Post('export/attendance')
  @ApiOperation({ summary: 'Export attendance analytics' })
  @ApiResponse({ status: 200, description: 'Attendance analytics exported successfully' })
  async exportAttendanceAnalytics(
    @Body(ValidationPipe) exportOptions: ExportOptions,
    @Res() res: Response,
  ) {
    const exportResult = await this.exportService.exportAttendanceAnalytics(exportOptions);

    res.setHeader('Content-Type', exportResult.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
    res.setHeader('Content-Length', exportResult.size);

    return res.send(exportResult.content);
  }

  @Post('export/homework')
  @ApiOperation({ summary: 'Export homework analytics' })
  @ApiResponse({ status: 200, description: 'Homework analytics exported successfully' })
  async exportHomeworkAnalytics(
    @Body(ValidationPipe) exportOptions: ExportOptions,
    @Res() res: Response,
  ) {
    const exportResult = await this.exportService.exportHomeworkAnalytics(exportOptions);

    res.setHeader('Content-Type', exportResult.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
    res.setHeader('Content-Length', exportResult.size);

    return res.send(exportResult.content);
  }

  @Post('export/teachers')
  @ApiOperation({ summary: 'Export teacher performance data' })
  @ApiResponse({ status: 200, description: 'Teacher performance data exported successfully' })
  async exportTeacherPerformance(
    @Body(ValidationPipe) exportData: { teacherId?: string; options: ExportOptions },
    @Res() res: Response,
  ) {
    const exportResult = await this.exportService.exportTeacherPerformance(
      exportData.teacherId,
      exportData.options
    );

    res.setHeader('Content-Type', exportResult.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
    res.setHeader('Content-Length', exportResult.size);

    return res.send(exportResult.content);
  }

  @Post('export/financial')
  @ApiOperation({ summary: 'Export financial report' })
  @ApiResponse({ status: 200, description: 'Financial report exported successfully' })
  @ApiResponse({ status: 400, description: 'Date range is required' })
  async exportFinancialReport(
    @Body(ValidationPipe) exportOptions: ExportOptions,
    @Res() res: Response,
  ) {
    const exportResult = await this.exportService.exportFinancialReport(exportOptions);

    res.setHeader('Content-Type', exportResult.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
    res.setHeader('Content-Length', exportResult.size);

    return res.send(exportResult.content);
  }

  @Post('export/comprehensive')
  @ApiOperation({ summary: 'Export comprehensive analytics report' })
  @ApiResponse({ status: 200, description: 'Comprehensive report exported successfully' })
  async exportComprehensiveReport(
    @Body(ValidationPipe) exportOptions: ExportOptions,
    @Res() res: Response,
  ) {
    const exportResult = await this.exportService.exportComprehensiveReport(exportOptions);

    res.setHeader('Content-Type', exportResult.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
    res.setHeader('Content-Length', exportResult.size);

    return res.send(exportResult.content);
  }

  @Post('export/preview')
  @ApiOperation({ summary: 'Get export preview and estimated file size' })
  @ApiResponse({ status: 200, description: 'Export preview generated successfully' })
  async getExportPreview(
    @Body(ValidationPipe) previewData: { exportType: string; options: ExportOptions }
  ) {
    const preview = await this.exportService.generateExportSummary(
      previewData.exportType,
      previewData.options
    );
    return this.responseService.success('Export preview generated successfully', preview);
  }

  // Quick Analytics Endpoints
  @Get('quick-stats')
  @ApiOperation({ summary: 'Get quick analytics statistics' })
  @ApiResponse({ status: 200, description: 'Quick stats returned successfully' })
  async getQuickStats() {
    const widgets = await this.dashboardService.getDashboardWidgets();
    const quickStats = {
      totalStudents: widgets.totalStudents,
      activeStudents: widgets.activeStudents,
      todaysClasses: widgets.todaysClasses.length,
      ongoingClasses: widgets.todaysClasses.filter(c => c.status === 'ongoing').length,
      alertsCount: widgets.alerts.length,
      highPriorityAlerts: widgets.alerts.filter(a => a.priority === 'high').length,
      quickStats: widgets.quickStats,
    };

    return this.responseService.success('Quick stats retrieved successfully', quickStats);
  }

  @Get('alerts')
  @ApiOperation({ summary: 'Get current system alerts' })
  @ApiResponse({ status: 200, description: 'System alerts returned successfully' })
  async getSystemAlerts() {
    const widgets = await this.dashboardService.getDashboardWidgets();
    return this.responseService.success('System alerts retrieved successfully', widgets.alerts);
  }

  @Get('trends/weekly')
  @ApiOperation({ summary: 'Get weekly analytics trends' })
  @ApiResponse({ status: 200, description: 'Weekly trends returned successfully' })
  async getWeeklyTrends() {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const [attendanceData, homeworkData] = await Promise.all([
      this.attendanceService.getAttendanceAnalytics(startDate, endDate),
      this.homeworkService.getHomeworkAnalytics(startDate, endDate),
    ]);

    const trends = {
      attendance: attendanceData.attendanceTrends,
      homework: homeworkData.completionTrends,
      period: {
        startDate,
        endDate,
        days: 7,
      },
    };

    return this.responseService.success('Weekly trends retrieved successfully', trends);
  }

  @Get('summary/:period')
  @ApiOperation({ summary: 'Get analytics summary for a specific period' })
  @ApiResponse({ status: 200, description: 'Analytics summary returned successfully' })
  async getAnalyticsSummary(@Param('period') period: 'daily' | 'weekly' | 'monthly') {
    const startDate = new Date();
    const endDate = new Date();

    switch (period) {
      case 'daily':
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
        break;
      case 'weekly':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'monthly':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
    }

    const [
      dashboardData,
      attendanceData,
      homeworkData,
    ] = await Promise.all([
      this.dashboardService.getDashboardWidgets(),
      this.attendanceService.getAttendanceAnalytics(startDate, endDate),
      this.homeworkService.getHomeworkAnalytics(startDate, endDate),
    ]);

    const summary = {
      period,
      dateRange: { startDate, endDate },
      dashboard: {
        totalStudents: dashboardData.totalStudents,
        activeStudents: dashboardData.activeStudents,
        revenue: dashboardData.totalRevenue,
        alertsCount: dashboardData.alerts.length,
      },
      attendance: {
        overallRate: attendanceData.overallStats.overallAttendanceRate,
        problematicStudentsCount: attendanceData.problematicStudents.length,
        totalSessions: attendanceData.overallStats.totalSessions,
      },
      homework: {
        completionRate: homeworkData.overallStats.overallCompletionRate,
        averageGrade: homeworkData.overallStats.averageGrade,
        totalAssignments: homeworkData.overallStats.totalAssignments,
      },
    };

    return this.responseService.success(`${period} analytics summary retrieved successfully`, summary);
  }
}