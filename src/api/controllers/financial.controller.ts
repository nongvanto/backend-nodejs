import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  ParseIntPipe,
  ValidationPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ManagerPortalGuard } from '@application/auth/guards/manager-portal.guard';
import { ResponseService } from '@application/services/response.service';
import { FinancialService } from '@application/services/financial.service';
import { InvoiceService } from '@application/services/invoice.service';
import { PaymentTrackingService } from '@application/services/payment-tracking.service';
import { FinancialReportingService } from '@application/services/financial-reporting.service';
import { PaymentUpdateDto } from '@api/dto/enrollment/payment-update.dto';

@ApiTags('Financial Management')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), ManagerPortalGuard)
@Controller('v1/financial')
export class FinancialController {
  constructor(
    private readonly financialService: FinancialService,
    private readonly invoiceService: InvoiceService,
    private readonly paymentTrackingService: PaymentTrackingService,
    private readonly reportingService: FinancialReportingService,
    private readonly responseService: ResponseService,
  ) {}

  @Get('fees/:enrollmentId')
  @ApiOperation({ summary: 'Calculate fees for an enrollment' })
  @ApiResponse({ status: 200, description: 'Fee calculation returned successfully' })
  @ApiResponse({ status: 404, description: 'Enrollment not found' })
  async calculateFees(@Param('enrollmentId') enrollmentId: string) {
    const feeCalculation = await this.financialService.calculateFees(enrollmentId);
    return this.responseService.success('Fee calculation retrieved successfully', feeCalculation);
  }

  @Post('payments/:enrollmentId')
  @ApiOperation({ summary: 'Update payment for an enrollment' })
  @ApiResponse({ status: 200, description: 'Payment updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid payment data' })
  @ApiResponse({ status: 404, description: 'Enrollment not found' })
  async updatePayment(
    @Param('enrollmentId') enrollmentId: string,
    @Body(ValidationPipe) paymentData: PaymentUpdateDto,
  ) {
    const updatedEnrollment = await this.financialService.updatePayment(enrollmentId, paymentData);
    return this.responseService.success('Payment updated successfully', updatedEnrollment);
  }

  @Get('overdue')
  @ApiOperation({ summary: 'Get overdue enrollments' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Days overdue threshold' })
  @ApiResponse({ status: 200, description: 'Overdue enrollments returned successfully' })
  async getOverdueEnrollments(@Query('days', new ParseIntPipe({ optional: true })) days?: number) {
    const overdueEnrollments = await this.financialService.getOverdueEnrollments(days);
    return this.responseService.success('overdueEnrollmentsOverdue enrollments retrieved successfully', overdueEnrollments);
  }

  @Put('overdue/mark')
  @ApiOperation({ summary: 'Mark enrollments as overdue' })
  @ApiResponse({ status: 200, description: 'Enrollments marked as overdue successfully' })
  async markAsOverdue(@Body() data: { enrollmentIds: string[] }) {
    const updatedEnrollments = await this.financialService.markAsOverdue(data.enrollmentIds);
    return this.responseService.success('updatedEnrollmentsEnrollments marked as overdue successfully', updatedEnrollments);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get financial summary' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Financial summary returned successfully' })
  async getFinancialSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const summary = await this.financialService.getFinancialSummary(start, end);
    return this.responseService.success('summaryFinancial summary retrieved successfully', summary);
  }

  @Post('invoices/generate')
  @ApiOperation({ summary: 'Generate invoice for enrollment' })
  @ApiResponse({ status: 201, description: 'Invoice generated successfully' })
  @ApiResponse({ status: 404, description: 'Enrollment not found' })
  async generateInvoice(@Body() data: { enrollmentId: string; dueDate?: string; notes?: string }) {
    const invoiceData = {
      enrollmentId: data.enrollmentId,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      notes: data.notes,
    };

    const invoice = await this.invoiceService.generateInvoice(invoiceData);
    return this.responseService.success('invoiceInvoice generated successfully', invoice);
  }

  @Post('invoices/bulk-generate')
  @ApiOperation({ summary: 'Generate invoices for multiple enrollments' })
  @ApiResponse({ status: 201, description: 'Invoices generated successfully' })
  async generateBulkInvoices(@Body() data: { enrollmentIds: string[]; dueDate?: string }) {
    const dueDate = data.dueDate ? new Date(data.dueDate) : undefined;
    const invoices = await this.invoiceService.generateBulkInvoices(data.enrollmentIds, dueDate);
    return this.responseService.success('invoicesInvoices generated successfully', invoices);
  }

  @Get('invoices/preview/:enrollmentId')
  @ApiOperation({ summary: 'Get invoice preview for enrollment' })
  @ApiResponse({ status: 200, description: 'Invoice preview returned successfully' })
  @ApiResponse({ status: 404, description: 'Enrollment not found' })
  async getInvoicePreview(@Param('enrollmentId') enrollmentId: string) {
    const preview = await this.invoiceService.getInvoicePreview(enrollmentId);
    return this.responseService.success('previewInvoice preview retrieved successfully', preview);
  }

  @Post('payments/record')
  @ApiOperation({ summary: 'Record a new payment' })
  @ApiResponse({ status: 201, description: 'Payment recorded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid payment data' })
  @ApiResponse({ status: 404, description: 'Enrollment not found' })
  async recordPayment(@Body() paymentData: {
    enrollmentId: string;
    amount: number;
    paymentMethod: 'cash' | 'bank_transfer' | 'credit_card' | 'online';
    transactionId?: string;
    notes?: string;
    processedBy?: string;
  }) {
    const result = await this.paymentTrackingService.recordPayment(paymentData);
    return this.responseService.success('resultPayment recorded successfully', result);
  }

  @Get('payments/overdue-alerts')
  @ApiOperation({ summary: 'Get overdue payment alerts' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Days overdue threshold' })
  @ApiResponse({ status: 200, description: 'Overdue alerts returned successfully' })
  async getOverdueAlerts(@Query('days', new ParseIntPipe({ optional: true })) days?: number) {
    const alerts = await this.paymentTrackingService.getOverdueAlerts(days);
    return this.responseService.success('alertsOverdue alerts retrieved successfully', alerts);
  }

  @Put('payments/mark-overdue')
  @ApiOperation({ summary: 'Mark payments as overdue' })
  @ApiResponse({ status: 200, description: 'Payments marked as overdue successfully' })
  async markPaymentsOverdue(@Body() data: { enrollmentIds: string[] }) {
    const updatedEnrollments = await this.paymentTrackingService.markEnrollmentsOverdue(data.enrollmentIds);
    return this.responseService.success('updatedEnrollmentsPayments marked as overdue successfully', updatedEnrollments);
  }

  @Get('payments/summary')
  @ApiOperation({ summary: 'Get payment summary' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Payment summary returned successfully' })
  async getPaymentSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const summary = await this.paymentTrackingService.getPaymentSummary(start, end);
    return this.responseService.success('summaryPayment summary retrieved successfully', summary);
  }

  @Get('payments/reminders')
  @ApiOperation({ summary: 'Generate payment reminders' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Days until due' })
  @ApiResponse({ status: 200, description: 'Payment reminders generated successfully' })
  async generatePaymentReminders(@Query('days', new ParseIntPipe({ optional: true })) days?: number) {
    const reminders = await this.paymentTrackingService.generatePaymentReminders(days);
    return this.responseService.success('remindersPayment reminders generated successfully', reminders);
  }

  @Get('reports/revenue')
  @ApiOperation({ summary: 'Generate revenue report' })
  @ApiQuery({ name: 'startDate', required: true, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: true, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Revenue report generated successfully' })
  async generateRevenueReport(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const report = await this.reportingService.generateRevenueReport(start, end);
    return this.responseService.success('reportRevenue report generated successfully', report);
  }

  @Get('reports/payment-analytics')
  @ApiOperation({ summary: 'Generate payment analytics report' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Payment analytics generated successfully' })
  async generatePaymentAnalytics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const analytics = await this.reportingService.generatePaymentAnalytics(start, end);
    return this.responseService.success('analyticsPayment analytics generated successfully', analytics);
  }

  @Get('reports/discount-analytics')
  @ApiOperation({ summary: 'Generate discount analytics report' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date (ISO string)' })
  @ApiResponse({ status: 200, description: 'Discount analytics generated successfully' })
  async generateDiscountAnalytics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const analytics = await this.reportingService.generateDiscountAnalytics(start, end);
    return this.responseService.success('analyticsDiscount analytics generated successfully', analytics);
  }

  @Get('reports/quick-stats')
  @ApiOperation({ summary: 'Get quick financial statistics' })
  @ApiResponse({ status: 200, description: 'Quick stats returned successfully' })
  async getQuickStats() {
    const stats = await this.reportingService.getQuickStats();
    return this.responseService.success('statsQuick stats retrieved successfully', stats);
  }
}