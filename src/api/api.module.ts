import { Module } from '@nestjs/common';
import { AuthController } from '@api/controllers/auth.controller';
import { ProfileController } from '@api/controllers/profile.controller';
import { HelloController } from '@api/controllers/hello.controller';
import { StudentController } from '@api/controllers/student.controller';
import { EnrollmentController } from '@api/controllers/enrollment.controller';
import { CourseController } from '@api/controllers/course.controller';
import { ClassController } from '@api/controllers/class.controller';
import { FinancialController } from '@api/controllers/financial.controller';
import { AnalyticsController } from '@api/controllers/analytics.controller';
import { TeacherPortalController } from '@api/controllers/teacher-portal.controller';
import { MonitoringController } from '@api/controllers/monitoring.controller';
import { ApplicationModule } from '@application/application.module';
import { ResponseService } from '@application/services/response.service';
import { ResponseInterceptor } from '@application/interceptors/response.interceptor';

@Module({
  imports: [ApplicationModule],
  controllers: [
    AuthController,
    ProfileController,
    HelloController,
    StudentController,
    EnrollmentController,
    CourseController,
    ClassController,
    FinancialController,
    AnalyticsController,
    TeacherPortalController,
    MonitoringController,
  ],
  providers: [ResponseService, ResponseInterceptor],
})
export class ApiModule {}
