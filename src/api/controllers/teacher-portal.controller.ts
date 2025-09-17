import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiBearerAuth,
  ApiConsumes,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { TeacherPortalGuard } from '@application/auth/guards/teacher-portal.guard';
import { TeacherClassService } from '@application/services/teacher-class.service';
import { GradeManagementService } from '@application/services/grade-management.service';
import { GradeAnalyticsService } from '@application/services/grade-analytics.service';
import { AttendanceService, BulkAttendanceDto } from '@application/services/attendance.service';
import { HomeworkService, CreateHomeworkDto, UpdateHomeworkDto } from '@application/services/homework.service';
import { StudentProgressService, CreateProgressNoteDto, UpdateProgressNoteDto } from '@application/services/student-progress.service';
import { ResponseService } from '@application/services/response.service';
import { CreateClassNoteDto, UpdateClassNoteDto } from '@domain/entities/education/ClassNote';
import { CreateClassMaterialDto, UpdateClassMaterialDto } from '@domain/entities/education/ClassMaterial';
import { CreateAssessmentDto, UpdateAssessmentDto } from '@domain/entities/education/Assessment';
import { CreateGradeDto, UpdateGradeDto, BulkGradeDto } from '@domain/entities/education/Grade';
import { AuthenticatedRequest } from '@application/interfaces/authenticated-request.interface';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';

@ApiTags('Teacher Portal')
@ApiBearerAuth()
@Controller('api/teacher-portal')
@UseGuards(TeacherPortalGuard)
export class TeacherPortalController {
  constructor(
    private readonly teacherClassService: TeacherClassService,
    private readonly gradeManagementService: GradeManagementService,
    private readonly gradeAnalyticsService: GradeAnalyticsService,
    private readonly attendanceService: AttendanceService,
    private readonly homeworkService: HomeworkService,
    private readonly studentProgressService: StudentProgressService,
    private readonly responseService: ResponseService,
  ) {}

  @ApiOperation({ summary: 'Get all classes assigned to the authenticated teacher' })
  @ApiResponse({ status: 200, description: 'Classes retrieved successfully.' })
  @ApiResponse({ status: 401, description: 'Unauthorized - Valid teacher token required.' })
  @Get('my-classes')
  async getMyClasses(@Request() req: AuthenticatedRequest) {
    try {
      const classes = await this.teacherClassService.getAssignedClasses(req.user.id);
      return this.responseService.success('My classes retrieved successfully', classes);
    } catch (error) {
      return this.responseService.error('Failed to retrieve classes', error.message);
    }
  }

  @ApiOperation({ summary: 'Get detailed information about a specific class' })
  @ApiParam({ name: 'classId', description: 'Unique identifier of the class', type: 'string' })
  @ApiResponse({ status: 200, description: 'Class details retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Class not found or not assigned to teacher.' })
  @ApiResponse({ status: 401, description: 'Unauthorized - Valid teacher token required.' })
  @Get('classes/:classId')
  async getClassDetails(@Param('classId') classId: string, @Request() req: AuthenticatedRequest) {
    try {
      const classDetails = await this.teacherClassService.getClassDetails(classId, req.user.id);
      return this.responseService.success('Class details retrieved successfully', classDetails);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class details', error.message);
    }
  }

  @Get('classes/:classId/roster')
  async getClassRoster(@Param('classId') classId: string, @Request() req: AuthenticatedRequest) {
    try {
      const roster = await this.teacherClassService.getClassRoster(classId, req.user.id);
      return this.responseService.success('Class roster retrieved successfully', roster);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class roster', error.message);
    }
  }

  @Get('classes/:classId/schedule')
  async getClassSchedule(
    @Param('classId') classId: string,
    @Request() req: AuthenticatedRequest,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    try {
      const start = startDate ? new Date(startDate) : undefined;
      const end = endDate ? new Date(endDate) : undefined;

      const schedule = await this.teacherClassService.getClassSchedule(classId, req.user.id, start, end);
      return this.responseService.success('Class schedule retrieved successfully', schedule);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class schedule', error.message);
    }
  }

  @Get('classes/:classId/upcoming-sessions')
  async getUpcomingSessions(@Param('classId') classId: string, @Request() req: AuthenticatedRequest) {
    try {
      const sessions = await this.teacherClassService.getUpcomingSessions(classId, req.user.id);
      return this.responseService.success('Upcoming sessions retrieved successfully', sessions);
    } catch (error) {
      return this.responseService.error('Failed to retrieve upcoming sessions', error.message);
    }
  }

  @Post('classes/:classId/notes')
  async createClassNote(
    @Param('classId') classId: string,
    @Body() noteData: Omit<CreateClassNoteDto, 'classId'>,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const note = await this.teacherClassService.createClassNote(req.user.id, {
        ...noteData,
        classId,
      });
      return this.responseService.success('Class note created successfully', note);
    } catch (error) {
      return this.responseService.error('Failed to create class note', error.message);
    }
  }

  @Put('notes/:noteId')
  async updateClassNote(
    @Param('noteId') noteId: string,
    @Body() noteData: UpdateClassNoteDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const note = await this.teacherClassService.updateClassNote(noteId, req.user.id, noteData);
      return this.responseService.success('Class note updated successfully', note);
    } catch (error) {
      return this.responseService.error('Failed to update class note', error.message);
    }
  }

  @Delete('notes/:noteId')
  async deleteClassNote(@Param('noteId') noteId: string, @Request() req: AuthenticatedRequest) {
    try {
      await this.teacherClassService.deleteClassNote(noteId, req.user.id);
      return this.responseService.success('Class note deleted successfully');
    } catch (error) {
      return this.responseService.error('Failed to delete class note', error.message);
    }
  }

  @Get('classes/:classId/notes')
  async getClassNotes(@Param('classId') classId: string, @Request() req: AuthenticatedRequest) {
    try {
      const notes = await this.teacherClassService.getClassNotes(classId, req.user.id);
      return this.responseService.success('Class notes retrieved successfully', notes);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class notes', error.message);
    }
  }

  @Post('classes/:classId/materials')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/materials',
      filename: (req, file, cb) => {
        const filename = `${uuidv4()}${extname(file.originalname)}`;
        cb(null, filename);
      },
    }),
    fileFilter: (req, file, cb) => {
      const allowedTypes = /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|jpg|jpeg|png|gif|mp4|mp3|txt|zip|rar)$/i;
      if (allowedTypes.test(file.originalname)) {
        cb(null, true);
      } else {
        cb(new BadRequestException('Invalid file type'), false);
      }
    },
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB limit
    },
  }))
  async uploadMaterial(
    @Param('classId') classId: string,
    @UploadedFile() file: any,
    @Body() materialData: Omit<CreateClassMaterialDto, 'classId' | 'fileName' | 'originalName' | 'filePath' | 'fileSize' | 'mimeType'>,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      if (!file) {
        throw new BadRequestException('File is required');
      }

      // Ensure upload directory exists
      const uploadDir = './uploads/materials';
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const material = await this.teacherClassService.createClassMaterial(req.user.id, {
        ...materialData,
        classId,
        fileName: file.filename,
        originalName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
      });

      return this.responseService.success('Teaching material uploaded successfully', material);
    } catch (error) {
      // Clean up uploaded file if material creation fails
      if (file && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return this.responseService.error('Failed to upload teaching material', error.message);
    }
  }

  @Put('materials/:materialId')
  async updateMaterial(
    @Param('materialId') materialId: string,
    @Body() materialData: UpdateClassMaterialDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const material = await this.teacherClassService.updateClassMaterial(materialId, req.user.id, materialData);
      return this.responseService.success('Teaching material updated successfully', material);
    } catch (error) {
      return this.responseService.error('Failed to update teaching material', error.message);
    }
  }

  @Delete('materials/:materialId')
  async deleteMaterial(@Param('materialId') materialId: string, @Request() req: AuthenticatedRequest) {
    try {
      await this.teacherClassService.deleteClassMaterial(materialId, req.user.id);
      return this.responseService.success('Teaching material deleted successfully');
    } catch (error) {
      return this.responseService.error('Failed to delete teaching material', error.message);
    }
  }

  @Get('classes/:classId/materials')
  async getClassMaterials(@Param('classId') classId: string, @Request() req: AuthenticatedRequest) {
    try {
      const materials = await this.teacherClassService.getClassMaterials(classId, req.user.id);
      return this.responseService.success('Class materials retrieved successfully', materials);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class materials', error.message);
    }
  }

  @Get('my-materials')
  async getMyMaterials(
    @Request() req: AuthenticatedRequest,
    @Query('category') category?: string,
    @Query('tags') tags?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    try {
      const filters = {
        category,
        tags: tags ? tags.split(',') : undefined,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      };

      const materials = await this.teacherClassService.getTeacherMaterials(req.user.id, filters);
      return this.responseService.success('My materials retrieved successfully', materials);
    } catch (error) {
      return this.responseService.error('Failed to retrieve materials', error.message);
    }
  }

  @Get('my-notes')
  async getMyNotes(
    @Request() req: AuthenticatedRequest,
    @Query('type') type?: string,
    @Query('priority') priority?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    try {
      const filters = {
        type,
        priority,
        dateFrom: dateFrom ? new Date(dateFrom) : undefined,
        dateTo: dateTo ? new Date(dateTo) : undefined,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      };

      const notes = await this.teacherClassService.getTeacherNotes(req.user.id, filters);
      return this.responseService.success('My notes retrieved successfully', notes);
    } catch (error) {
      return this.responseService.error('Failed to retrieve notes', error.message);
    }
  }

  // Assessment Management
  @Post('assessments')
  async createAssessment(
    @Body() assessmentData: CreateAssessmentDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const assessment = await this.gradeManagementService.createAssessment(req.user.id, assessmentData);
      return this.responseService.success('Assessment created successfully', assessment);
    } catch (error) {
      return this.responseService.error('Failed to create assessment', error.message);
    }
  }

  @Put('assessments/:assessmentId')
  async updateAssessment(
    @Param('assessmentId') assessmentId: string,
    @Body() updateData: UpdateAssessmentDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const assessment = await this.gradeManagementService.updateAssessment(assessmentId, req.user.id, updateData);
      return this.responseService.success('Assessment updated successfully', assessment);
    } catch (error) {
      return this.responseService.error('Failed to update assessment', error.message);
    }
  }

  @Delete('assessments/:assessmentId')
  async deleteAssessment(
    @Param('assessmentId') assessmentId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      await this.gradeManagementService.deleteAssessment(assessmentId, req.user.id);
      return this.responseService.success('Assessment deleted successfully');
    } catch (error) {
      return this.responseService.error('Failed to delete assessment', error.message);
    }
  }

  @Get('assessments')
  async getMyAssessments(
    @Request() req: AuthenticatedRequest,
    @Query('classId') classId?: string,
  ) {
    try {
      const assessments = await this.gradeManagementService.getTeacherAssessments(req.user.id, classId);
      return this.responseService.success('Assessments retrieved successfully', assessments);
    } catch (error) {
      return this.responseService.error('Failed to retrieve assessments', error.message);
    }
  }

  @Put('assessments/:assessmentId/publish')
  async publishAssessment(
    @Param('assessmentId') assessmentId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const assessment = await this.gradeManagementService.publishAssessment(assessmentId, req.user.id);
      return this.responseService.success('Assessment published successfully', assessment);
    } catch (error) {
      return this.responseService.error('Failed to publish assessment', error.message);
    }
  }

  // Grade Management
  @Post('grades')
  async createGrade(
    @Body() gradeData: CreateGradeDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const grade = await this.gradeManagementService.createGrade(req.user.id, gradeData);
      return this.responseService.success('Grade created successfully', grade);
    } catch (error) {
      return this.responseService.error('Failed to create grade', error.message);
    }
  }

  @Post('grades/bulk')
  async createBulkGrades(
    @Body() bulkData: BulkGradeDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const grades = await this.gradeManagementService.bulkCreateGrades(req.user.id, bulkData);
      return this.responseService.success('Bulk grades created successfully', grades);
    } catch (error) {
      return this.responseService.error('Failed to create bulk grades', error.message);
    }
  }

  @Put('grades/:gradeId')
  async updateGrade(
    @Param('gradeId') gradeId: string,
    @Body() updateData: UpdateGradeDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const grade = await this.gradeManagementService.updateGrade(gradeId, req.user.id, updateData);
      return this.responseService.success('Grade updated successfully', grade);
    } catch (error) {
      return this.responseService.error('Failed to update grade', error.message);
    }
  }

  @Get('assessments/:assessmentId/grades')
  async getAssessmentGrades(
    @Param('assessmentId') assessmentId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const grades = await this.gradeManagementService.getAssessmentGrades(assessmentId, req.user.id);
      return this.responseService.success('Assessment grades retrieved successfully', grades);
    } catch (error) {
      return this.responseService.error('Failed to retrieve assessment grades', error.message);
    }
  }

  @Get('classes/:classId/grades')
  async getClassGrades(
    @Param('classId') classId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const grades = await this.gradeManagementService.getClassGrades(classId, req.user.id);
      return this.responseService.success('Class grades retrieved successfully', grades);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class grades', error.message);
    }
  }

  @Get('students/:studentId/grades')
  async getStudentGrades(
    @Param('studentId') studentId: string,
    @Request() req: AuthenticatedRequest,
    @Query('classId') classId?: string,
  ) {
    try {
      const grades = await this.gradeManagementService.getStudentGrades(studentId, classId);
      return this.responseService.success('Student grades retrieved successfully', grades);
    } catch (error) {
      return this.responseService.error('Failed to retrieve student grades', error.message);
    }
  }

  @Put('grades/:gradeId/excuse')
  async excuseGrade(
    @Param('gradeId') gradeId: string,
    @Body('reason') reason: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const grade = await this.gradeManagementService.excuseGrade(gradeId, req.user.id, reason);
      return this.responseService.success('Grade excused successfully', grade);
    } catch (error) {
      return this.responseService.error('Failed to excuse grade', error.message);
    }
  }

  @Get('grades/:gradeId/history')
  async getGradeHistory(
    @Param('gradeId') gradeId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const history = await this.gradeManagementService.getGradeHistory(gradeId, req.user.id);
      return this.responseService.success('Grade history retrieved successfully', history);
    } catch (error) {
      return this.responseService.error('Failed to retrieve grade history', error.message);
    }
  }

  // Grade Analytics
  @Get('analytics/overview')
  async getGradeOverview(@Request() req: AuthenticatedRequest) {
    try {
      const overview = await this.gradeAnalyticsService.getTeacherGradeOverview(req.user.id);
      return this.responseService.success('Grade overview retrieved successfully', overview);
    } catch (error) {
      return this.responseService.error('Failed to retrieve grade overview', error.message);
    }
  }

  @Get('classes/:classId/analytics')
  async getClassPerformanceAnalytics(
    @Param('classId') classId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const analytics = await this.gradeAnalyticsService.getClassPerformanceAnalytics(classId, req.user.id);
      return this.responseService.success('Class performance analytics retrieved successfully', analytics);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class analytics', error.message);
    }
  }

  @Get('students/:studentId/performance')
  async getStudentPerformance(
    @Param('studentId') studentId: string,
    @Query('classId') classId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const performance = await this.gradeAnalyticsService.getStudentPerformanceDetail(
        studentId,
        classId,
        req.user.id
      );
      return this.responseService.success('Student performance retrieved successfully', performance);
    } catch (error) {
      return this.responseService.error('Failed to retrieve student performance', error.message);
    }
  }

  @Get('classes/:classId/trends')
  async getGradeTrends(
    @Param('classId') classId: string,
    @Request() req: AuthenticatedRequest,
    @Query('timeframe') timeframe: 'week' | 'month' | 'semester' = 'month',
  ) {
    try {
      const trends = await this.gradeAnalyticsService.getGradeTrends(classId, req.user.id, timeframe);
      return this.responseService.success('Grade trends retrieved successfully', trends);
    } catch (error) {
      return this.responseService.error('Failed to retrieve grade trends', error.message);
    }
  }

  // Attendance Management
  @ApiOperation({ summary: 'Record attendance for a single student' })
  @ApiBody({
    description: 'Student attendance data',
    schema: {
      type: 'object',
      properties: {
        classId: { type: 'string', description: 'Class identifier' },
        studentId: { type: 'string', description: 'Student identifier' },
        sessionDate: { type: 'string', format: 'date', description: 'Session date (YYYY-MM-DD)' },
        status: { type: 'string', enum: ['present', 'absent', 'late', 'excused'], description: 'Attendance status' },
        arrivalTime: { type: 'string', format: 'time', description: 'Time of arrival (optional)' },
        notes: { type: 'string', description: 'Additional notes (optional)' }
      },
      required: ['classId', 'studentId', 'sessionDate', 'status']
    }
  })
  @ApiResponse({ status: 201, description: 'Attendance recorded successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid attendance data.' })
  @ApiResponse({ status: 401, description: 'Unauthorized - Valid teacher token required.' })
  @Post('attendance/record')
  async recordAttendance(
    @Body() attendanceData: {
      classId: string;
      studentId: string;
      sessionDate: string;
      status: 'present' | 'absent' | 'late' | 'excused';
      arrivalTime?: string;
      notes?: string;
    },
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const attendance = await this.attendanceService.recordAttendance(
        req.user.id,
        attendanceData.classId,
        attendanceData.studentId,
        new Date(attendanceData.sessionDate),
        attendanceData.status,
        attendanceData.arrivalTime ? new Date(attendanceData.arrivalTime) : undefined,
        attendanceData.notes
      );
      return this.responseService.success('Attendance recorded successfully', attendance);
    } catch (error) {
      return this.responseService.error('Failed to record attendance', error.message);
    }
  }

  @Post('attendance/bulk')
  async bulkRecordAttendance(
    @Body() bulkData: BulkAttendanceDto & { sessionDate: string },
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const bulkAttendanceData: BulkAttendanceDto = {
        ...bulkData,
        sessionDate: new Date(bulkData.sessionDate),
      };
      const attendance = await this.attendanceService.bulkRecordAttendance(req.user.id, bulkAttendanceData);
      return this.responseService.success('Bulk attendance recorded successfully', attendance);
    } catch (error) {
      return this.responseService.error('Failed to record bulk attendance', error.message);
    }
  }

  @Put('attendance/:attendanceId')
  async updateAttendance(
    @Param('attendanceId') attendanceId: string,
    @Body() updateData: {
      status?: 'present' | 'absent' | 'late' | 'excused';
      arrivalTime?: string;
      notes?: string;
    },
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const attendance = await this.attendanceService.updateAttendance(
        attendanceId,
        req.user.id,
        updateData.status,
        updateData.arrivalTime ? new Date(updateData.arrivalTime) : undefined,
        updateData.notes
      );
      return this.responseService.success('Attendance updated successfully', attendance);
    } catch (error) {
      return this.responseService.error('Failed to update attendance', error.message);
    }
  }

  @Get('classes/:classId/attendance/:sessionDate')
  async getSessionAttendance(
    @Param('classId') classId: string,
    @Param('sessionDate') sessionDate: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const attendance = await this.attendanceService.getSessionAttendance(
        classId,
        new Date(sessionDate),
        req.user.id
      );
      return this.responseService.success('Session attendance retrieved successfully', attendance);
    } catch (error) {
      return this.responseService.error('Failed to retrieve session attendance', error.message);
    }
  }

  @Get('students/:studentId/attendance')
  async getStudentAttendanceHistory(
    @Param('studentId') studentId: string,
    @Request() req: AuthenticatedRequest,
    @Query('classId') classId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    try {
      if (!classId) {
        return this.responseService.error('Class ID is required', 'Missing classId query parameter');
      }

      const attendance = await this.attendanceService.getStudentAttendanceHistory(
        studentId,
        classId,
        req.user.id,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );
      return this.responseService.success('Student attendance history retrieved successfully', attendance);
    } catch (error) {
      return this.responseService.error('Failed to retrieve student attendance history', error.message);
    }
  }

  @Get('classes/:classId/attendance-report')
  async getClassAttendanceReport(
    @Param('classId') classId: string,
    @Request() req: AuthenticatedRequest,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    try {
      const report = await this.attendanceService.getClassAttendanceReport(
        classId,
        req.user.id,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );
      return this.responseService.success('Class attendance report retrieved successfully', report);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class attendance report', error.message);
    }
  }

  @Get('attendance/alerts')
  async getAttendanceAlerts(@Request() req: AuthenticatedRequest) {
    try {
      const alerts = await this.attendanceService.getAttendanceAlerts(req.user.id);
      return this.responseService.success('Attendance alerts retrieved successfully', alerts);
    } catch (error) {
      return this.responseService.error('Failed to retrieve attendance alerts', error.message);
    }
  }

  @Get('attendance/overview')
  async getAttendanceOverview(@Request() req: AuthenticatedRequest) {
    try {
      const overview = await this.attendanceService.getTeacherAttendanceOverview(req.user.id);
      return this.responseService.success('Attendance overview retrieved successfully', overview);
    } catch (error) {
      return this.responseService.error('Failed to retrieve attendance overview', error.message);
    }
  }

  // Homework Management
  @ApiOperation({ summary: 'Create a new homework assignment' })
  @ApiBody({
    description: 'Homework assignment details',
    schema: {
      type: 'object',
      properties: {
        classId: { type: 'string', description: 'Class identifier' },
        title: { type: 'string', description: 'Homework title' },
        description: { type: 'string', description: 'Homework description' },
        dueDate: { type: 'string', format: 'date-time', description: 'Due date and time' },
        totalPoints: { type: 'number', description: 'Total points for the assignment' },
        instructions: { type: 'string', description: 'Assignment instructions (optional)' }
      },
      required: ['classId', 'title', 'description', 'dueDate', 'totalPoints']
    }
  })
  @ApiResponse({ status: 201, description: 'Homework created successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid homework data.' })
  @ApiResponse({ status: 401, description: 'Unauthorized - Valid teacher token required.' })
  @Post('homework')
  async createHomework(
    @Body() homeworkData: CreateHomeworkDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const homework = await this.homeworkService.createHomework(req.user.id, homeworkData);
      return this.responseService.success('Homework created successfully', homework);
    } catch (error) {
      return this.responseService.error('Failed to create homework', error.message);
    }
  }

  @Put('homework/:homeworkId')
  async updateHomework(
    @Param('homeworkId') homeworkId: string,
    @Body() updateData: UpdateHomeworkDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const homework = await this.homeworkService.updateHomework(homeworkId, req.user.id, updateData);
      return this.responseService.success('Homework updated successfully', homework);
    } catch (error) {
      return this.responseService.error('Failed to update homework', error.message);
    }
  }

  @Delete('homework/:homeworkId')
  async deleteHomework(
    @Param('homeworkId') homeworkId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      await this.homeworkService.deleteHomework(homeworkId, req.user.id);
      return this.responseService.success('Homework deleted successfully');
    } catch (error) {
      return this.responseService.error('Failed to delete homework', error.message);
    }
  }

  @Get('homework')
  async getMyHomeworks(
    @Request() req: AuthenticatedRequest,
    @Query('classId') classId?: string,
  ) {
    try {
      const homeworks = await this.homeworkService.getTeacherHomeworks(req.user.id, classId);
      return this.responseService.success('Homeworks retrieved successfully', homeworks);
    } catch (error) {
      return this.responseService.error('Failed to retrieve homeworks', error.message);
    }
  }

  @Get('homework/:homeworkId/overview')
  async getHomeworkOverview(
    @Param('homeworkId') homeworkId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const overview = await this.homeworkService.getHomeworkOverview(homeworkId, req.user.id);
      return this.responseService.success('Homework overview retrieved successfully', overview);
    } catch (error) {
      return this.responseService.error('Failed to retrieve homework overview', error.message);
    }
  }

  @Get('homework/:homeworkId/submissions')
  async getHomeworkSubmissions(
    @Param('homeworkId') homeworkId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const submissions = await this.homeworkService.getHomeworkSubmissions(homeworkId, req.user.id);
      return this.responseService.success('Homework submissions retrieved successfully', submissions);
    } catch (error) {
      return this.responseService.error('Failed to retrieve homework submissions', error.message);
    }
  }

  @Put('homework/submissions/:submissionId/grade')
  async gradeSubmission(
    @Param('submissionId') submissionId: string,
    @Body() gradeData: { grade: number; feedback?: string },
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const submission = await this.homeworkService.gradeSubmission(
        submissionId,
        req.user.id,
        gradeData.grade,
        gradeData.feedback
      );
      return this.responseService.success('Submission graded successfully', submission);
    } catch (error) {
      return this.responseService.error('Failed to grade submission', error.message);
    }
  }

  @Put('homework/:homeworkId/bulk-grade')
  async bulkGradeSubmissions(
    @Param('homeworkId') homeworkId: string,
    @Body() bulkData: { grades: { submissionId: string; grade: number; feedback?: string }[] },
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const submissions = await this.homeworkService.bulkGradeSubmissions(
        homeworkId,
        req.user.id,
        bulkData.grades
      );
      return this.responseService.success('Bulk grading completed successfully', submissions);
    } catch (error) {
      return this.responseService.error('Failed to complete bulk grading', error.message);
    }
  }

  @Get('homework/alerts')
  async getHomeworkAlerts(@Request() req: AuthenticatedRequest) {
    try {
      const alerts = await this.homeworkService.getHomeworkAlerts(req.user.id);
      return this.responseService.success('Homework alerts retrieved successfully', alerts);
    } catch (error) {
      return this.responseService.error('Failed to retrieve homework alerts', error.message);
    }
  }

  @Get('students/:studentId/homework-progress')
  async getStudentHomeworkProgress(
    @Param('studentId') studentId: string,
    @Query('classId') classId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const progress = await this.homeworkService.getStudentHomeworkProgress(studentId, classId, req.user.id);
      return this.responseService.success('Student homework progress retrieved successfully', progress);
    } catch (error) {
      return this.responseService.error('Failed to retrieve student homework progress', error.message);
    }
  }

  @Get('classes/:classId/homework-progress')
  async getClassHomeworkProgress(
    @Param('classId') classId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const progress = await this.homeworkService.getClassHomeworkProgress(classId, req.user.id);
      return this.responseService.success('Class homework progress retrieved successfully', progress);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class homework progress', error.message);
    }
  }

  // Student Progress Tracking
  @Post('progress-notes')
  async createProgressNote(
    @Body() noteData: CreateProgressNoteDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const note = await this.studentProgressService.createProgressNote(req.user.id, noteData);
      return this.responseService.success('Progress note created successfully', note);
    } catch (error) {
      return this.responseService.error('Failed to create progress note', error.message);
    }
  }

  @Put('progress-notes/:noteId')
  async updateProgressNote(
    @Param('noteId') noteId: string,
    @Body() updateData: UpdateProgressNoteDto,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const note = await this.studentProgressService.updateProgressNote(noteId, req.user.id, updateData);
      return this.responseService.success('Progress note updated successfully', note);
    } catch (error) {
      return this.responseService.error('Failed to update progress note', error.message);
    }
  }

  @Delete('progress-notes/:noteId')
  async deleteProgressNote(
    @Param('noteId') noteId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      await this.studentProgressService.deleteProgressNote(noteId, req.user.id);
      return this.responseService.success('Progress note deleted successfully');
    } catch (error) {
      return this.responseService.error('Failed to delete progress note', error.message);
    }
  }

  @Get('students/:studentId/progress-notes')
  async getStudentProgressNotes(
    @Param('studentId') studentId: string,
    @Query('classId') classId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const notes = await this.studentProgressService.getStudentProgressNotes(studentId, classId, req.user.id);
      return this.responseService.success('Student progress notes retrieved successfully', notes);
    } catch (error) {
      return this.responseService.error('Failed to retrieve student progress notes', error.message);
    }
  }

  @Get('students/:studentId/comprehensive-progress')
  async getComprehensiveStudentProgress(
    @Param('studentId') studentId: string,
    @Query('classId') classId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const progress = await this.studentProgressService.getComprehensiveStudentProgress(
        studentId,
        classId,
        req.user.id
      );
      return this.responseService.success('Comprehensive student progress retrieved successfully', progress);
    } catch (error) {
      return this.responseService.error('Failed to retrieve comprehensive student progress', error.message);
    }
  }

  @Get('classes/:classId/progress-summary')
  async getClassProgressSummary(
    @Param('classId') classId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    try {
      const summary = await this.studentProgressService.getClassProgressSummary(classId, req.user.id);
      return this.responseService.success('Class progress summary retrieved successfully', summary);
    } catch (error) {
      return this.responseService.error('Failed to retrieve class progress summary', error.message);
    }
  }

  @Get('progress/overview')
  async getProgressOverview(@Request() req: AuthenticatedRequest) {
    try {
      const overview = await this.studentProgressService.getTeacherProgressOverview(req.user.id);
      return this.responseService.success('Progress overview retrieved successfully', overview);
    } catch (error) {
      return this.responseService.error('Failed to retrieve progress overview', error.message);
    }
  }
}