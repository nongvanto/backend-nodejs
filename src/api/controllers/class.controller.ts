import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { LoggingInterceptor } from '@application/interceptors/logging.interceptor';
import { ManagerPortalGuard } from '@application/auth/guards/manager-portal.guard';
import { ClassService } from '@application/services/class.service';
import { ResponseService } from '@application/services/response.service';
import { CreateClassDto } from '@api/dto/class/create-class.dto';
import { CreateClassSessionDto } from '@api/dto/class/create-class-session.dto';

@ApiTags('classes')
@Controller({
  path: 'classes',
  version: '1',
})
@UseGuards(ThrottlerGuard, AuthGuard('jwt'), ManagerPortalGuard)
@UseInterceptors(LoggingInterceptor)
@ApiBearerAuth()
export class ClassController {
  constructor(
    private readonly classService: ClassService,
    private readonly responseService: ResponseService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new class with schedule (Manager Portal)' })
  @ApiResponse({ status: 201, description: 'Class successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async createClass(@Body() createClassDto: CreateClassDto) {
    const classData = {
      ...createClassDto,
      startDate: new Date(createClassDto.startDate),
      endDate: new Date(createClassDto.endDate),
    };

    const classEntity = await this.classService.createClass(classData);
    return this.responseService.created(
      classEntity,
      'Class created successfully',
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all classes with filtering (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Classes retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @ApiQuery({ name: 'courseId', required: false, description: 'Filter by course ID' })
  @ApiQuery({ name: 'teacherId', required: false, description: 'Filter by teacher ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by class status' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter by start date' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter by end date' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  async getAllClasses(
    @Query('courseId') courseId?: string,
    @Query('teacherId') teacherId?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await this.classService.findAllClasses({
      courseId,
      teacherId,
      status,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      page,
      limit,
    });
    return this.responseService.retrieved(
      result,
      'Classes retrieved successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get class by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Class retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Class not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getClassById(@Param('id') id: string) {
    const classEntity = await this.classService.findClassById(id);
    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }
    return this.responseService.retrieved(
      classEntity,
      'Class retrieved successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update class by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Class updated successfully.' })
  @ApiResponse({ status: 404, description: 'Class not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async updateClass(
    @Param('id') id: string,
    @Body() updateData: any,
  ) {
    const classEntity = await this.classService.updateClass(id, updateData);
    return this.responseService.updated(
      classEntity,
      'Class updated successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete class by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Class deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Class not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async deleteClass(@Param('id') id: string) {
    await this.classService.deleteClass(id);
    return this.responseService.success('Class deleted successfully');
  }

  // Class Capacity Management
  @Get(':id/capacity')
  @ApiOperation({ summary: 'Get class capacity information (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Class capacity retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Class not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getClassCapacity(@Param('id') id: string) {
    const capacity = await this.classService.getClassCapacity(id);
    return this.responseService.retrieved(
      capacity,
      'Class capacity retrieved successfully',
    );
  }

  @Put(':id/capacity')
  @ApiOperation({ summary: 'Update class current student count (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Class capacity updated successfully.' })
  @ApiResponse({ status: 404, description: 'Class not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async updateClassCapacity(
    @Param('id') id: string,
    @Body('currentStudents') currentStudents: number,
  ) {
    const classEntity = await this.classService.updateClassCapacity(id, currentStudents);
    return this.responseService.updated(
      classEntity,
      'Class capacity updated successfully',
    );
  }

  // Class Sessions Management
  @Get(':id/sessions')
  @ApiOperation({ summary: 'Get all sessions for a class (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Class sessions retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getClassSessions(@Param('id') classId: string) {
    const sessions = await this.classService.getClassSessions(classId);
    return this.responseService.retrieved(
      sessions,
      'Class sessions retrieved successfully',
    );
  }

  @Post('sessions')
  @ApiOperation({ summary: 'Create a new class session with teacher assignment (Manager Portal)' })
  @ApiResponse({ status: 201, description: 'Class session successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request - Teacher conflict or validation error.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async createClassSession(@Body() createSessionDto: CreateClassSessionDto) {
    const sessionData = {
      ...createSessionDto,
      sessionDate: new Date(createSessionDto.sessionDate),
    };

    const session = await this.classService.createClassSession(sessionData);
    return this.responseService.created(
      session,
      'Class session created successfully',
    );
  }

  @Put('sessions/:sessionId')
  @ApiOperation({ summary: 'Update class session (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Session updated successfully.' })
  @ApiResponse({ status: 404, description: 'Session not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async updateClassSession(
    @Param('sessionId') sessionId: string,
    @Body() updateData: any,
  ) {
    const session = await this.classService.updateClassSession(sessionId, updateData);
    return this.responseService.updated(
      session,
      'Session updated successfully',
    );
  }

  @Delete('sessions/:sessionId')
  @ApiOperation({ summary: 'Delete class session (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Session deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Session not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async deleteClassSession(@Param('sessionId') sessionId: string) {
    await this.classService.deleteClassSession(sessionId);
    return this.responseService.success('Session deleted successfully');
  }

  // Teacher Availability
  @Get('teachers/:teacherId/availability')
  @ApiOperation({ summary: 'Check teacher availability for specific time (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Teacher availability retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @ApiQuery({ name: 'sessionDate', required: true, description: 'Session date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'startTime', required: true, description: 'Start time (HH:mm)' })
  @ApiQuery({ name: 'endTime', required: true, description: 'End time (HH:mm)' })
  async checkTeacherAvailability(
    @Param('teacherId') teacherId: string,
    @Query('sessionDate') sessionDate: string,
    @Query('startTime') startTime: string,
    @Query('endTime') endTime: string,
  ) {
    const availability = await this.classService.checkTeacherAvailability(
      teacherId,
      new Date(sessionDate),
      startTime,
      endTime,
    );
    return this.responseService.retrieved(
      availability,
      'Teacher availability retrieved successfully',
    );
  }

  @Get('teachers/:teacherId/sessions')
  @ApiOperation({ summary: 'Get all sessions for a teacher (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Teacher sessions retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getTeacherSessions(@Param('teacherId') teacherId: string) {
    const sessions = await this.classService.getTeacherSessions(teacherId);
    return this.responseService.retrieved(
      sessions,
      'Teacher sessions retrieved successfully',
    );
  }

  @Get('teachers/:teacherId/upcoming-sessions')
  @ApiOperation({ summary: 'Get upcoming sessions for a teacher (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Upcoming sessions retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @ApiQuery({ name: 'days', required: false, description: 'Number of days to look ahead (default: 7)' })
  async getTeacherUpcomingSessions(
    @Param('teacherId') teacherId: string,
    @Query('days') days?: number,
  ) {
    const sessions = await this.classService.getTeacherUpcomingSessions(teacherId, days);
    return this.responseService.retrieved(
      sessions,
      'Upcoming sessions retrieved successfully',
    );
  }

  @Get('teachers/:teacherId/availability-report')
  @ApiOperation({ summary: 'Get teacher availability report for date range (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Availability report retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  async getTeacherAvailabilityReport(
    @Param('teacherId') teacherId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    const report = await this.classService.getTeacherAvailabilityReport(
      teacherId,
      new Date(startDate),
      new Date(endDate),
    );
    return this.responseService.retrieved(
      report,
      'Availability report retrieved successfully',
    );
  }
}