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
import { CourseService } from '@application/services/course.service';
import { ResponseService } from '@application/services/response.service';
import { CreateCourseDto } from '@api/dto/course/create-course.dto';
import { UpdateCourseDto } from '@api/dto/course/update-course.dto';

@ApiTags('courses')
@Controller({
  path: 'courses',
  version: '1',
})
@UseGuards(ThrottlerGuard, AuthGuard('jwt'), ManagerPortalGuard)
@UseInterceptors(LoggingInterceptor)
@ApiBearerAuth()
export class CourseController {
  constructor(
    private readonly courseService: CourseService,
    private readonly responseService: ResponseService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new course (Manager Portal)' })
  @ApiResponse({ status: 201, description: 'Course successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async createCourse(@Body() createCourseDto: CreateCourseDto) {
    const course = await this.courseService.createCourse(createCourseDto);
    return this.responseService.created(
      course,
      'Course created successfully',
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all courses with filtering (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Courses retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @ApiQuery({ name: 'courseType', required: false, description: 'Filter by course type' })
  @ApiQuery({ name: 'level', required: false, description: 'Filter by course level' })
  @ApiQuery({ name: 'isActive', required: false, description: 'Filter by active status' })
  @ApiQuery({ name: 'search', required: false, description: 'Search by name or description' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  async getAllCourses(
    @Query('courseType') courseType?: string,
    @Query('level') level?: string,
    @Query('isActive') isActive?: boolean,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await this.courseService.findAllCourses({
      courseType,
      level,
      isActive,
      search,
      page,
      limit,
    });
    return this.responseService.retrieved(
      result,
      'Courses retrieved successfully',
    );
  }

  @Get('active')
  @ApiOperation({ summary: 'Get all active courses (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Active courses retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getActiveCourses() {
    const courses = await this.courseService.findActiveCourses();
    return this.responseService.retrieved(
      courses,
      'Active courses retrieved successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Course retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Course not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getCourseById(@Param('id') id: string) {
    const course = await this.courseService.findCourseById(id);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    return this.responseService.retrieved(
      course,
      'Course retrieved successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update course by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Course updated successfully.' })
  @ApiResponse({ status: 404, description: 'Course not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async updateCourse(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
  ) {
    const course = await this.courseService.updateCourse(id, updateCourseDto);
    return this.responseService.updated(
      course,
      'Course updated successfully',
    );
  }

  @Put(':id/activate')
  @ApiOperation({ summary: 'Activate course (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Course activated successfully.' })
  @ApiResponse({ status: 404, description: 'Course not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async activateCourse(@Param('id') id: string) {
    const course = await this.courseService.activateCourse(id);
    return this.responseService.updated(
      course,
      'Course activated successfully',
    );
  }

  @Put(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate course (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Course deactivated successfully.' })
  @ApiResponse({ status: 404, description: 'Course not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async deactivateCourse(@Param('id') id: string) {
    const course = await this.courseService.deactivateCourse(id);
    return this.responseService.updated(
      course,
      'Course deactivated successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete course by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Course deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Course not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async deleteCourse(@Param('id') id: string) {
    await this.courseService.deleteCourse(id);
    return this.responseService.success('Course deleted successfully');
  }

  @Get('code/:courseCode')
  @ApiOperation({ summary: 'Get course by course code (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Course retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Course not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getCourseByCode(@Param('courseCode') courseCode: string) {
    const course = await this.courseService.findCourseByCode(courseCode);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    return this.responseService.retrieved(
      course,
      'Course retrieved successfully',
    );
  }
}