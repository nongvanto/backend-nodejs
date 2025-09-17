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
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { LoggingInterceptor } from '@application/interceptors/logging.interceptor';
import { ManagerPortalGuard } from '@application/auth/guards/manager-portal.guard';
import { StudentService } from '@application/services/student.service';
import { ResponseService } from '@application/services/response.service';
import { CreateStudentDto } from '@api/dto/student/create-student.dto';
import { UpdateStudentDto } from '@api/dto/student/update-student.dto';
import { StudentQueryDto } from '@api/dto/student/student-query.dto';
import { BulkImportStudentDto } from '@api/dto/student/bulk-import-student.dto';

@ApiTags('students')
@Controller({
  path: 'students',
  version: '1',
})
@UseGuards(ThrottlerGuard, AuthGuard('jwt'), ManagerPortalGuard)
@UseInterceptors(LoggingInterceptor)
@ApiBearerAuth()
export class StudentController {
  constructor(
    private readonly studentService: StudentService,
    private readonly responseService: ResponseService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new student (Manager Portal)' })
  @ApiResponse({ status: 201, description: 'Student successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async createStudent(@Body() createStudentDto: CreateStudentDto) {
    const studentData = {
      ...createStudentDto,
      dateOfBirth: createStudentDto.dateOfBirth ? new Date(createStudentDto.dateOfBirth) : undefined,
      enrollmentDate: createStudentDto.enrollmentDate ? new Date(createStudentDto.enrollmentDate) : undefined,
    };

    const student = await this.studentService.createStudent(studentData);
    return this.responseService.created(
      student,
      'Student created successfully',
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all students with filtering and search (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Students retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by student status' })
  @ApiQuery({ name: 'search', required: false, description: 'Search by name, email, or student code' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  async getAllStudents(@Query() query: StudentQueryDto) {
    const result = await this.studentService.findAllStudents(query);
    return this.responseService.retrieved(
      result,
      'Students retrieved successfully',
    );
  }

  @Get('search')
  @ApiOperation({ summary: 'Search students by query (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Search results retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @ApiQuery({ name: 'q', description: 'Search query' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by student status' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  async searchStudents(
    @Query('q') query: string,
    @Query() filters: Omit<StudentQueryDto, 'search'>,
  ) {
    const result = await this.studentService.searchStudents(query, filters);
    return this.responseService.retrieved(
      result,
      'Search results retrieved successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get student by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Student retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getStudentById(@Param('id') id: string) {
    const student = await this.studentService.findStudentById(id);
    if (!student) {
      throw new NotFoundException('Student not found');
    }
    return this.responseService.retrieved(
      student,
      'Student retrieved successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update student by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Student updated successfully.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async updateStudent(
    @Param('id') id: string,
    @Body() updateStudentDto: UpdateStudentDto,
  ) {
    const updateData = {
      ...updateStudentDto,
      dateOfBirth: updateStudentDto.dateOfBirth ? new Date(updateStudentDto.dateOfBirth) : undefined,
    };

    const student = await this.studentService.updateStudent(id, updateData);
    return this.responseService.updated(
      student,
      'Student updated successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete student by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Student deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async deleteStudent(@Param('id') id: string) {
    await this.studentService.deleteStudent(id);
    return this.responseService.success('Student deleted successfully');
  }

  @Post('bulk-import')
  @Throttle({ default: { limit: 2, ttl: 300000 } }) // 2 requests per 5 minutes
  @ApiOperation({ summary: 'Bulk import students (Manager Portal)' })
  @ApiResponse({ status: 201, description: 'Students imported successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request - Validation errors.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async bulkImportStudents(@Body() bulkImportDto: BulkImportStudentDto) {
    const studentsData = bulkImportDto.students.map(student => ({
      ...student,
      dateOfBirth: student.dateOfBirth ? new Date(student.dateOfBirth) : undefined,
      enrollmentDate: student.enrollmentDate ? new Date(student.enrollmentDate) : undefined,
    }));

    const students = await this.studentService.bulkCreateStudents(studentsData);
    return this.responseService.created(
      { imported: students.length, students },
      `Successfully imported ${students.length} students`,
    );
  }

  @Get('by-class/:classId')
  @ApiOperation({ summary: 'Get students by class ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Students retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getStudentsByClass(@Param('classId') classId: string) {
    const students = await this.studentService.getStudentsByClass(classId);
    return this.responseService.retrieved(
      students,
      'Class students retrieved successfully',
    );
  }

  @Get('code/:studentCode')
  @ApiOperation({ summary: 'Get student by student code (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Student retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Student not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getStudentByCode(@Param('studentCode') studentCode: string) {
    const student = await this.studentService.findStudentByCode(studentCode);
    if (!student) {
      throw new NotFoundException('Student not found');
    }
    return this.responseService.retrieved(
      student,
      'Student retrieved successfully',
    );
  }
}