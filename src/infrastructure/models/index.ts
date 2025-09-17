import { Connection } from 'mongoose';
import {
  PROFILE_MODEL_PROVIDER,
  DB_PROVIDER,
  AUTH_MODEL_PROVIDER,
  STUDENT_MODEL_PROVIDER,
  ENROLLMENT_MODEL_PROVIDER,
  COURSE_MODEL_PROVIDER,
  CLASS_MODEL_PROVIDER,
  CLASS_SESSION_MODEL_PROVIDER,
  ATTENDANCE_MODEL_PROVIDER,
  HOMEWORK_MODEL_PROVIDER
} from '@constants';
import { ProfileSchema } from './profile.model';
import { AuthSchema } from './auth.model';
import { StudentSchema } from './student.model';
import { EnrollmentSchema } from './enrollment.model';
import { CourseSchema } from './course.model';
import { ClassSchema } from './class.model';
import { ClassSessionSchema } from './class-session.model';
import { AttendanceSchema } from './attendance.model';
import { HomeworkSchema } from './homework.model';

export const modelProviders = [
  {
    provide: PROFILE_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('Profile', ProfileSchema),
    inject: [DB_PROVIDER],
  },
  {
    provide: AUTH_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('Auth', AuthSchema),
    inject: [DB_PROVIDER],
  },
  {
    provide: STUDENT_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('Student', StudentSchema),
    inject: [DB_PROVIDER],
  },
  {
    provide: ENROLLMENT_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('Enrollment', EnrollmentSchema),
    inject: [DB_PROVIDER],
  },
  {
    provide: COURSE_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('Course', CourseSchema),
    inject: [DB_PROVIDER],
  },
  {
    provide: CLASS_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('Class', ClassSchema),
    inject: [DB_PROVIDER],
  },
  {
    provide: CLASS_SESSION_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('ClassSession', ClassSessionSchema),
    inject: [DB_PROVIDER],
  },
  {
    provide: ATTENDANCE_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('Attendance', AttendanceSchema),
    inject: [DB_PROVIDER],
  },
  {
    provide: HOMEWORK_MODEL_PROVIDER,
    useFactory: (connection: Connection) => connection.model('Homework', HomeworkSchema),
    inject: [DB_PROVIDER],
  },
];
