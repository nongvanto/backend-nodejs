import { Module } from '@nestjs/common';
import { DatabaseModule } from '@infrastructure/database/database.module';
import { modelProviders } from '@infrastructure/models';
import { StudentRepository } from '@infrastructure/repository/student.repository';
import { EnrollmentRepository } from '@infrastructure/repository/enrollment.repository';
import { CourseRepository } from '@infrastructure/repository/course.repository';
import { ClassRepository } from '@infrastructure/repository/class.repository';
import { ClassSessionRepository } from '@infrastructure/repository/class-session.repository';
import { AttendanceRepository } from '@infrastructure/repository/attendance.repository';
import { HomeworkRepository } from '@infrastructure/repository/homework.repository';
import { ClassMaterialRepository } from '@infrastructure/repository/class-material.repository';
import { ClassNoteRepository } from '@infrastructure/repository/class-note.repository';
import { AssessmentRepository } from '@infrastructure/repository/assessment.repository';
import { GradeRepository } from '@infrastructure/repository/grade.repository';
import { GradeHistoryRepository } from '@infrastructure/repository/grade-history.repository';
import { HomeworkSubmissionRepository } from '@infrastructure/repository/homework-submission.repository';
import { StudentService } from '@application/services/student.service';
import { TeacherClassService } from '@application/services/teacher-class.service';
import { EnrollmentService } from '@application/services/enrollment.service';
import { CourseService } from '@application/services/course.service';
import { ClassService } from '@application/services/class.service';
import { FinancialService } from '@application/services/financial.service';
import { InvoiceService } from '@application/services/invoice.service';
import { PaymentTrackingService } from '@application/services/payment-tracking.service';
import { FinancialReportingService } from '@application/services/financial-reporting.service';
import { DashboardWidgetsService } from '@application/services/dashboard-widgets.service';
import { AttendanceAnalyticsService } from '@application/services/attendance-analytics.service';
import { HomeworkAnalyticsService } from '@application/services/homework-analytics.service';
import { TeacherPerformanceService } from '@application/services/teacher-performance.service';
import { AnalyticsExportService } from '@application/services/analytics-export.service';
import { PerformanceMonitoringService } from '@application/services/performance-monitoring.service';
import { LoggerService } from '@application/services/logger.service';
import { GradeManagementService } from '@application/services/grade-management.service';
import { AttendanceService } from '@application/services/attendance.service';
import { HomeworkService } from '@application/services/homework.service';
import { StudentProgressService } from '@application/services/student-progress.service';
import { GradeAnalyticsService } from '@application/services/grade-analytics.service';
import { StudentDomainService } from '@domain/services/education/student-domain.service';
import { ClassDomainService } from '@domain/services/education/class-domain.service';

@Module({
  imports: [DatabaseModule],
  providers: [
    StudentService,
    TeacherClassService,
    EnrollmentService,
    CourseService,
    ClassService,
    FinancialService,
    InvoiceService,
    PaymentTrackingService,
    FinancialReportingService,
    DashboardWidgetsService,
    AttendanceAnalyticsService,
    HomeworkAnalyticsService,
    TeacherPerformanceService,
    AnalyticsExportService,
    PerformanceMonitoringService,
    LoggerService,
    GradeManagementService,
    AttendanceService,
    HomeworkService,
    StudentProgressService,
    GradeAnalyticsService,
    StudentDomainService,
    ClassDomainService,
    {
      provide: 'IStudentRepository',
      useClass: StudentRepository,
    },
    {
      provide: 'IEnrollmentRepository',
      useClass: EnrollmentRepository,
    },
    {
      provide: 'ICourseRepository',
      useClass: CourseRepository,
    },
    {
      provide: 'IClassRepository',
      useClass: ClassRepository,
    },
    {
      provide: 'IClassSessionRepository',
      useClass: ClassSessionRepository,
    },
    {
      provide: 'IAttendanceRepository',
      useClass: AttendanceRepository,
    },
    {
      provide: 'IHomeworkRepository',
      useClass: HomeworkRepository,
    },
    {
      provide: 'IClassMaterialRepository',
      useClass: ClassMaterialRepository,
    },
    {
      provide: 'IClassNoteRepository',
      useClass: ClassNoteRepository,
    },
    {
      provide: 'IAssessmentRepository',
      useClass: AssessmentRepository,
    },
    {
      provide: 'IGradeRepository',
      useClass: GradeRepository,
    },
    {
      provide: 'IGradeHistoryRepository',
      useClass: GradeHistoryRepository,
    },
    {
      provide: 'IHomeworkSubmissionRepository',
      useClass: HomeworkSubmissionRepository,
    },
    ...modelProviders,
  ],
  exports: [
    StudentService,
    TeacherClassService,
    EnrollmentService,
    CourseService,
    ClassService,
    FinancialService,
    InvoiceService,
    PaymentTrackingService,
    FinancialReportingService,
    DashboardWidgetsService,
    AttendanceAnalyticsService,
    HomeworkAnalyticsService,
    TeacherPerformanceService,
    AnalyticsExportService,
    PerformanceMonitoringService,
    LoggerService,
    GradeManagementService,
    AttendanceService,
    HomeworkService,
    StudentProgressService,
    GradeAnalyticsService,
    StudentDomainService,
    ClassDomainService,
    'IStudentRepository',
    'IEnrollmentRepository',
    'ICourseRepository',
    'IClassRepository',
    'IClassSessionRepository',
    'IAttendanceRepository',
    'IHomeworkRepository',
    'IClassMaterialRepository',
    'IClassNoteRepository',
    'IAssessmentRepository',
    'IGradeRepository',
    'IGradeHistoryRepository',
    'IHomeworkSubmissionRepository',
  ],
})
export class EducationModule {}