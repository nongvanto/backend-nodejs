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
import { EnrollmentService } from '@application/services/enrollment.service';
import { ResponseService } from '@application/services/response.service';
import { CreateEnrollmentDto } from '@api/dto/enrollment/create-enrollment.dto';
import { UpdateEnrollmentDto } from '@api/dto/enrollment/update-enrollment.dto';
import { PaymentUpdateDto } from '@api/dto/enrollment/payment-update.dto';

@ApiTags('enrollments')
@Controller({
  path: 'enrollments',
  version: '1',
})
@UseGuards(ThrottlerGuard, AuthGuard('jwt'), ManagerPortalGuard)
@UseInterceptors(LoggingInterceptor)
@ApiBearerAuth()
export class EnrollmentController {
  constructor(
    private readonly enrollmentService: EnrollmentService,
    private readonly responseService: ResponseService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Enroll student in class with discount (Manager Portal)' })
  @ApiResponse({ status: 201, description: 'Student enrolled successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async enrollStudent(@Body() createEnrollmentDto: CreateEnrollmentDto) {
    const enrollment = await this.enrollmentService.enrollStudentInClass(createEnrollmentDto);
    return this.responseService.created(
      enrollment,
      'Student enrolled successfully',
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all enrollments with filtering (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Enrollments retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  @ApiQuery({ name: 'studentId', required: false, description: 'Filter by student ID' })
  @ApiQuery({ name: 'classId', required: false, description: 'Filter by class ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by enrollment status' })
  @ApiQuery({ name: 'paymentStatus', required: false, description: 'Filter by payment status' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  async getAllEnrollments(
    @Query('studentId') studentId?: string,
    @Query('classId') classId?: string,
    @Query('status') status?: string,
    @Query('paymentStatus') paymentStatus?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await this.enrollmentService.findAllEnrollments({
      studentId,
      classId,
      status,
      paymentStatus,
      page,
      limit,
    });
    return this.responseService.retrieved(
      result,
      'Enrollments retrieved successfully',
    );
  }

  @Get('pending-payments')
  @ApiOperation({ summary: 'Get enrollments with pending payments (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Pending payments retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getPendingPayments() {
    const enrollments = await this.enrollmentService.findPendingPayments();
    return this.responseService.retrieved(
      enrollments,
      'Pending payments retrieved successfully',
    );
  }

  @Get('student/:studentId')
  @ApiOperation({ summary: 'Get enrollments by student ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Student enrollments retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getEnrollmentsByStudent(@Param('studentId') studentId: string) {
    const enrollments = await this.enrollmentService.findEnrollmentsByStudent(studentId);
    return this.responseService.retrieved(
      enrollments,
      'Student enrollments retrieved successfully',
    );
  }

  @Get('class/:classId')
  @ApiOperation({ summary: 'Get enrollments by class ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Class enrollments retrieved successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getEnrollmentsByClass(@Param('classId') classId: string) {
    const enrollments = await this.enrollmentService.findEnrollmentsByClass(classId);
    return this.responseService.retrieved(
      enrollments,
      'Class enrollments retrieved successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get enrollment by ID (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Enrollment retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Enrollment not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async getEnrollmentById(@Param('id') id: string) {
    const enrollment = await this.enrollmentService.findEnrollmentById(id);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }
    return this.responseService.retrieved(
      enrollment,
      'Enrollment retrieved successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update enrollment (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Enrollment updated successfully.' })
  @ApiResponse({ status: 404, description: 'Enrollment not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async updateEnrollment(
    @Param('id') id: string,
    @Body() updateEnrollmentDto: UpdateEnrollmentDto,
  ) {
    const enrollment = await this.enrollmentService.updateEnrollment(id, updateEnrollmentDto);
    return this.responseService.updated(
      enrollment,
      'Enrollment updated successfully',
    );
  }

  @Put(':id/payment')
  @ApiOperation({ summary: 'Update enrollment payment (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Payment updated successfully.' })
  @ApiResponse({ status: 404, description: 'Enrollment not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async updatePayment(
    @Param('id') id: string,
    @Body() paymentUpdateDto: PaymentUpdateDto,
  ) {
    const enrollment = await this.enrollmentService.updatePayment(id, paymentUpdateDto);
    return this.responseService.updated(
      enrollment,
      'Payment updated successfully',
    );
  }

  @Put(':id/complete')
  @ApiOperation({ summary: 'Complete enrollment with final grade (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Enrollment completed successfully.' })
  @ApiResponse({ status: 404, description: 'Enrollment not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async completeEnrollment(
    @Param('id') id: string,
    @Body('finalGrade') finalGrade?: number,
  ) {
    const enrollment = await this.enrollmentService.completeEnrollment(id, finalGrade);
    return this.responseService.updated(
      enrollment,
      'Enrollment completed successfully',
    );
  }

  @Put(':id/drop')
  @ApiOperation({ summary: 'Drop enrollment (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Enrollment dropped successfully.' })
  @ApiResponse({ status: 404, description: 'Enrollment not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async dropEnrollment(
    @Param('id') id: string,
    @Body('reason') reason?: string,
  ) {
    const enrollment = await this.enrollmentService.dropEnrollment(id, reason);
    return this.responseService.updated(
      enrollment,
      'Enrollment dropped successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete enrollment (Manager Portal)' })
  @ApiResponse({ status: 200, description: 'Enrollment deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Enrollment not found.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Manager access required.' })
  async deleteEnrollment(@Param('id') id: string) {
    await this.enrollmentService.deleteEnrollment(id);
    return this.responseService.success('Enrollment deleted successfully');
  }
}