import { Injectable, Inject, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { Homework, HomeworkSubmission } from '@domain/entities/education/Homework';
import { IHomeworkRepository, IHomeworkSubmissionRepository } from '@domain/interfaces/repositories/education/homework-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { v4 as uuidv4 } from 'uuid';

export interface CreateHomeworkDto {
  classId: string;
  title: string;
  description: string;
  dueDate: Date;
  type: 'exercise' | 'essay' | 'presentation' | 'test' | 'project';
  instructions?: string;
  maxGrade: number;
  attachments?: string[];
}

export interface UpdateHomeworkDto {
  title?: string;
  description?: string;
  dueDate?: Date;
  type?: 'exercise' | 'essay' | 'presentation' | 'test' | 'project';
  instructions?: string;
  maxGrade?: number;
  attachments?: string[];
  isActive?: boolean;
}

export interface HomeworkOverview {
  homework: Homework;
  totalStudents: number;
  submittedCount: number;
  gradedCount: number;
  pendingCount: number;
  lateCount: number;
  submissionRate: number;
  averageGrade?: number;
  isOverdue: boolean;
  daysUntilDue: number;
}

export interface StudentHomeworkProgress {
  studentId: string;
  studentName: string;
  totalHomeworks: number;
  submittedCount: number;
  gradedCount: number;
  averageGrade: number;
  lateSubmissions: number;
  missedHomeworks: number;
  submissionRate: number;
  currentStreak: number; // Consecutive on-time submissions
  isAtRisk: boolean;
  recentSubmissions: HomeworkSubmission[];
}

export interface HomeworkSubmissionDetails {
  submission: HomeworkSubmission;
  homework: Homework;
  studentName: string;
  isLate: boolean;
  daysLate?: number;
  canGrade: boolean;
}

@Injectable()
export class HomeworkService {
  constructor(
    @Inject('IHomeworkRepository') private readonly homeworkRepository: IHomeworkRepository,
    @Inject('IHomeworkSubmissionRepository') private readonly submissionRepository: IHomeworkSubmissionRepository,
    @Inject('IClassRepository') private readonly classRepository: IClassRepository,
    @Inject('IEnrollmentRepository') private readonly enrollmentRepository: IEnrollmentRepository,
  ) {}

  async createHomework(teacherId: string, homeworkData: CreateHomeworkDto): Promise<Homework> {
    await this.validateTeacherAccess(homeworkData.classId, teacherId);

    const homework: Partial<Homework> = {
      id: uuidv4(),
      ...homeworkData,
      teacherId,
      assignedDate: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return this.homeworkRepository.create(homework);
  }

  async updateHomework(homeworkId: string, teacherId: string, updateData: UpdateHomeworkDto): Promise<Homework> {
    const homework = await this.homeworkRepository.findById(homeworkId);

    if (!homework) {
      throw new NotFoundException('Homework not found');
    }

    if (homework.teacherId !== teacherId) {
      throw new ForbiddenException('You can only update your own homework assignments');
    }

    // Prevent changing due date if submissions already exist
    if (updateData.dueDate && updateData.dueDate !== homework.dueDate) {
      const submissions = await this.submissionRepository.findByHomeworkId(homeworkId);
      if (submissions.length > 0) {
        throw new BadRequestException('Cannot change due date when submissions already exist');
      }
    }

    return this.homeworkRepository.update(homeworkId, {
      ...updateData,
      updatedAt: new Date(),
    });
  }

  async deleteHomework(homeworkId: string, teacherId: string): Promise<void> {
    const homework = await this.homeworkRepository.findById(homeworkId);

    if (!homework) {
      throw new NotFoundException('Homework not found');
    }

    if (homework.teacherId !== teacherId) {
      throw new ForbiddenException('You can only delete your own homework assignments');
    }

    // Check if there are submissions
    const submissions = await this.submissionRepository.findByHomeworkId(homeworkId);
    if (submissions.length > 0) {
      throw new BadRequestException('Cannot delete homework with existing submissions');
    }

    await this.homeworkRepository.delete(homeworkId);
  }

  async getTeacherHomeworks(teacherId: string, classId?: string): Promise<Homework[]> {
    if (classId) {
      await this.validateTeacherAccess(classId, teacherId);
      return this.homeworkRepository.findByClassId(classId);
    }
    return this.homeworkRepository.findByTeacherId(teacherId);
  }

  async getHomeworkOverview(homeworkId: string, teacherId: string): Promise<HomeworkOverview> {
    const homework = await this.homeworkRepository.findById(homeworkId);

    if (!homework) {
      throw new NotFoundException('Homework not found');
    }

    if (homework.teacherId !== teacherId) {
      throw new ForbiddenException('You can only view your own homework assignments');
    }

    // Get all submissions for this homework
    const submissions = await this.submissionRepository.findByHomeworkId(homeworkId);

    // Get enrolled students count
    const enrollmentResult = await this.enrollmentRepository.findByClassId(homework.classId);
    const enrollments = Array.isArray(enrollmentResult)
      ? enrollmentResult
      : (enrollmentResult as any)?.enrollments || [];

    const totalStudents = enrollments.length;
    const submittedCount = submissions.filter(s => s.status !== 'not_submitted').length;
    const gradedCount = submissions.filter(s => s.status === 'graded').length;
    const pendingCount = submissions.filter(s => s.status === 'submitted').length;
    const lateCount = submissions.filter(s => s.status === 'late').length;
    const submissionRate = totalStudents > 0 ? (submittedCount / totalStudents) * 100 : 0;

    // Calculate average grade
    const gradedSubmissions = submissions.filter(s => s.grade !== undefined && s.grade !== null);
    const averageGrade = gradedSubmissions.length > 0
      ? gradedSubmissions.reduce((sum, s) => sum + s.grade!, 0) / gradedSubmissions.length
      : undefined;

    // Check if overdue
    const now = new Date();
    const isOverdue = homework.dueDate < now;
    const daysUntilDue = Math.ceil((homework.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    return {
      homework,
      totalStudents,
      submittedCount,
      gradedCount,
      pendingCount,
      lateCount,
      submissionRate,
      averageGrade,
      isOverdue,
      daysUntilDue,
    };
  }

  async getHomeworkSubmissions(homeworkId: string, teacherId: string): Promise<HomeworkSubmissionDetails[]> {
    const homework = await this.homeworkRepository.findById(homeworkId);

    if (!homework) {
      throw new NotFoundException('Homework not found');
    }

    if (homework.teacherId !== teacherId) {
      throw new ForbiddenException('You can only view submissions for your own homework assignments');
    }

    const submissions = await this.submissionRepository.findByHomeworkId(homeworkId);

    return submissions.map(submission => {
      const isLate = submission.submissionDate && submission.submissionDate > homework.dueDate;
      const daysLate = isLate && submission.submissionDate
        ? Math.ceil((submission.submissionDate.getTime() - homework.dueDate.getTime()) / (1000 * 60 * 60 * 24))
        : undefined;

      return {
        submission,
        homework,
        studentName: `Student ${submission.studentId}`, // In real implementation, fetch from student repository
        isLate: isLate || false,
        daysLate,
        canGrade: submission.status === 'submitted' || submission.status === 'late',
      };
    });
  }

  async gradeSubmission(
    submissionId: string,
    teacherId: string,
    grade: number,
    feedback?: string
  ): Promise<HomeworkSubmission> {
    const submission = await this.submissionRepository.findById(submissionId);

    if (!submission) {
      throw new NotFoundException('Submission not found');
    }

    const homework = await this.homeworkRepository.findById(submission.homeworkId);

    if (!homework || homework.teacherId !== teacherId) {
      throw new ForbiddenException('You can only grade submissions for your own homework assignments');
    }

    // Validate grade
    if (grade < 0 || grade > homework.maxGrade) {
      throw new BadRequestException(`Grade must be between 0 and ${homework.maxGrade}`);
    }

    return this.submissionRepository.update(submissionId, {
      grade,
      feedback,
      status: 'graded',
      gradedBy: teacherId,
      gradedAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async bulkGradeSubmissions(
    homeworkId: string,
    teacherId: string,
    grades: { submissionId: string; grade: number; feedback?: string }[]
  ): Promise<HomeworkSubmission[]> {
    const homework = await this.homeworkRepository.findById(homeworkId);

    if (!homework || homework.teacherId !== teacherId) {
      throw new ForbiddenException('You can only grade submissions for your own homework assignments');
    }

    const updatedSubmissions: HomeworkSubmission[] = [];

    for (const gradeData of grades) {
      const submission = await this.submissionRepository.findById(gradeData.submissionId);

      if (!submission || submission.homeworkId !== homeworkId) {
        continue; // Skip invalid submissions
      }

      // Validate grade
      if (gradeData.grade < 0 || gradeData.grade > homework.maxGrade) {
        continue; // Skip invalid grades
      }

      const updated = await this.submissionRepository.update(gradeData.submissionId, {
        grade: gradeData.grade,
        feedback: gradeData.feedback,
        status: 'graded',
        gradedBy: teacherId,
        gradedAt: new Date(),
        updatedAt: new Date(),
      });

      updatedSubmissions.push(updated);
    }

    return updatedSubmissions;
  }

  async getStudentHomeworkProgress(
    studentId: string,
    classId: string,
    teacherId: string
  ): Promise<StudentHomeworkProgress> {
    await this.validateTeacherAccess(classId, teacherId);

    // Get all homework for the class
    const allHomeworks = await this.homeworkRepository.findByClassId(classId);

    // Get student's submissions
    const studentSubmissions = await this.submissionRepository.findByStudentId(studentId);
    const classSubmissions = studentSubmissions.filter(s =>
      allHomeworks.some(h => h.id === s.homeworkId)
    );

    const totalHomeworks = allHomeworks.length;
    const submittedCount = classSubmissions.filter(s => s.status !== 'not_submitted').length;
    const gradedCount = classSubmissions.filter(s => s.status === 'graded').length;
    const lateSubmissions = classSubmissions.filter(s => s.status === 'late').length;
    const missedHomeworks = totalHomeworks - submittedCount;
    const submissionRate = totalHomeworks > 0 ? (submittedCount / totalHomeworks) * 100 : 100;

    // Calculate average grade
    const gradedSubmissions = classSubmissions.filter(s => s.grade !== undefined && s.grade !== null);
    const averageGrade = gradedSubmissions.length > 0
      ? gradedSubmissions.reduce((sum, s) => sum + s.grade!, 0) / gradedSubmissions.length
      : 0;

    // Calculate current streak (consecutive on-time submissions)
    let currentStreak = 0;
    const sortedSubmissions = classSubmissions
      .filter(s => s.submissionDate)
      .sort((a, b) => new Date(b.submissionDate!).getTime() - new Date(a.submissionDate!).getTime());

    for (const submission of sortedSubmissions) {
      const homework = allHomeworks.find(h => h.id === submission.homeworkId);
      if (homework && submission.submissionDate && submission.submissionDate <= homework.dueDate) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Determine if student is at risk
    const isAtRisk = submissionRate < 80 || averageGrade < 70 || lateSubmissions > totalHomeworks * 0.3;

    return {
      studentId,
      studentName: `Student ${studentId}`, // In real implementation, fetch from student repository
      totalHomeworks,
      submittedCount,
      gradedCount,
      averageGrade,
      lateSubmissions,
      missedHomeworks,
      submissionRate,
      currentStreak,
      isAtRisk,
      recentSubmissions: sortedSubmissions.slice(0, 5), // Latest 5 submissions
    };
  }

  async getClassHomeworkProgress(classId: string, teacherId: string): Promise<StudentHomeworkProgress[]> {
    await this.validateTeacherAccess(classId, teacherId);

    const enrollmentResult = await this.enrollmentRepository.findByClassId(classId);
    const enrollments = Array.isArray(enrollmentResult)
      ? enrollmentResult
      : (enrollmentResult as any)?.enrollments || [];

    const progressReports = await Promise.all(
      enrollments.map(enrollment =>
        this.getStudentHomeworkProgress(enrollment.studentId, classId, teacherId)
      )
    );

    return progressReports.sort((a, b) => a.submissionRate - b.submissionRate); // Worst performance first
  }

  async getHomeworkAlerts(teacherId: string): Promise<{
    overdueHomeworks: HomeworkOverview[];
    atRiskStudents: StudentHomeworkProgress[];
    pendingGrading: number;
    upcomingDueDates: Homework[];
  }> {
    const allHomeworks = await this.homeworkRepository.findByTeacherId(teacherId);
    const now = new Date();

    // Get overdue homeworks
    const overdueHomeworks: HomeworkOverview[] = [];
    for (const homework of allHomeworks) {
      if (homework.dueDate < now && homework.isActive) {
        const overview = await this.getHomeworkOverview(homework.id, teacherId);
        if (overview.pendingCount > 0) {
          overdueHomeworks.push(overview);
        }
      }
    }

    // Get upcoming due dates (next 7 days)
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const upcomingDueDates = allHomeworks.filter(homework =>
      homework.dueDate >= now &&
      homework.dueDate <= nextWeek &&
      homework.isActive
    ).sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

    // Count pending grading
    let pendingGrading = 0;
    for (const homework of allHomeworks) {
      const submissions = await this.submissionRepository.findByHomeworkId(homework.id);
      pendingGrading += submissions.filter(s => s.status === 'submitted' || s.status === 'late').length;
    }

    // Get at-risk students across all classes
    const classes = await this.classRepository.findByTeacherId(teacherId);
    const atRiskStudents: StudentHomeworkProgress[] = [];

    for (const classEntity of classes) {
      const classProgress = await this.getClassHomeworkProgress(classEntity.id, teacherId);
      const atRisk = classProgress.filter(progress => progress.isAtRisk);
      atRiskStudents.push(...atRisk);
    }

    return {
      overdueHomeworks,
      atRiskStudents: atRiskStudents.slice(0, 10), // Top 10 at-risk students
      pendingGrading,
      upcomingDueDates: upcomingDueDates.slice(0, 5), // Next 5 due dates
    };
  }

  private async validateTeacherAccess(classId: string, teacherId: string): Promise<void> {
    const classEntity = await this.classRepository.findById(classId);

    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    if (classEntity.teacherId !== teacherId) {
      throw new ForbiddenException('You do not have access to this class');
    }
  }
}