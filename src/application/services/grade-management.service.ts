import { Injectable, Inject, ForbiddenException, NotFoundException, BadRequestException } from '@nestjs/common';
import { Assessment, CreateAssessmentDto, UpdateAssessmentDto } from '@domain/entities/education/Assessment';
import { Grade, CreateGradeDto, UpdateGradeDto, BulkGradeDto } from '@domain/entities/education/Grade';
import { GradeHistory, CreateGradeHistoryDto } from '@domain/entities/education/GradeHistory';
import { IAssessmentRepository } from '@domain/interfaces/repositories/education/assessment-repository.interface';
import { IGradeRepository } from '@domain/interfaces/repositories/education/grade-repository.interface';
import { IGradeHistoryRepository } from '@domain/interfaces/repositories/education/grade-history-repository.interface';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class GradeManagementService {
  constructor(
    @Inject('IAssessmentRepository') private readonly assessmentRepository: IAssessmentRepository,
    @Inject('IGradeRepository') private readonly gradeRepository: IGradeRepository,
    @Inject('IGradeHistoryRepository') private readonly historyRepository: IGradeHistoryRepository,
    @Inject('IClassRepository') private readonly classRepository: IClassRepository,
    @Inject('IEnrollmentRepository') private readonly enrollmentRepository: IEnrollmentRepository,
  ) {}

  // Assessment Management
  async createAssessment(teacherId: string, assessmentData: CreateAssessmentDto): Promise<Assessment> {
    await this.validateTeacherAccess(assessmentData.classId, teacherId);

    // Validate weight doesn't exceed 100% when combined with existing assessments
    const existingAssessments = await this.assessmentRepository.findByClassAndTeacher(
      assessmentData.classId,
      teacherId
    );

    const totalWeight = existingAssessments.reduce((sum, existingAssessment) => sum + existingAssessment.weight, 0);
    if (totalWeight + assessmentData.weight > 100) {
      throw new BadRequestException(`Total assessment weight cannot exceed 100%. Current: ${totalWeight}%`);
    }

    const assessment: Partial<Assessment> = {
      id: uuidv4(),
      ...assessmentData,
      teacherId,
      isPublished: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return this.assessmentRepository.create(assessment);
  }

  async updateAssessment(assessmentId: string, teacherId: string, updateData: UpdateAssessmentDto): Promise<Assessment> {
    const assessment = await this.assessmentRepository.findById(assessmentId);

    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    if (assessment.teacherId !== teacherId) {
      throw new ForbiddenException('You can only update your own assessments');
    }

    // Check if there are existing grades before allowing major changes
    const existingGrades = await this.gradeRepository.findByAssessmentId(assessmentId);
    if (existingGrades.length > 0 && updateData.maxScore && updateData.maxScore !== assessment.maxScore) {
      throw new BadRequestException('Cannot change max score when grades already exist');
    }

    return this.assessmentRepository.update(assessmentId, {
      ...updateData,
      updatedAt: new Date(),
    });
  }

  async deleteAssessment(assessmentId: string, teacherId: string): Promise<void> {
    const assessment = await this.assessmentRepository.findById(assessmentId);

    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    if (assessment.teacherId !== teacherId) {
      throw new ForbiddenException('You can only delete your own assessments');
    }

    // Check if there are existing grades
    const existingGrades = await this.gradeRepository.findByAssessmentId(assessmentId);
    if (existingGrades.length > 0) {
      throw new BadRequestException('Cannot delete assessment with existing grades');
    }

    await this.assessmentRepository.delete(assessmentId);
  }

  async getTeacherAssessments(teacherId: string, classId?: string): Promise<Assessment[]> {
    if (classId) {
      await this.validateTeacherAccess(classId, teacherId);
      return this.assessmentRepository.findByClassAndTeacher(classId, teacherId);
    }
    return this.assessmentRepository.findByTeacherId(teacherId);
  }

  async publishAssessment(assessmentId: string, teacherId: string): Promise<Assessment> {
    const assessment = await this.assessmentRepository.findById(assessmentId);

    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    if (assessment.teacherId !== teacherId) {
      throw new ForbiddenException('You can only publish your own assessments');
    }

    return this.assessmentRepository.update(assessmentId, {
      isPublished: true,
      updatedAt: new Date(),
    });
  }

  // Grade Management
  async createGrade(teacherId: string, gradeData: CreateGradeDto): Promise<Grade> {
    const assessment = await this.assessmentRepository.findById(gradeData.assessmentId);

    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    await this.validateTeacherAccess(assessment.classId, teacherId);

    // Check if grade already exists
    const existingGrade = await this.gradeRepository.findByStudentAndAssessment(
      gradeData.studentId,
      gradeData.assessmentId
    );

    if (existingGrade) {
      throw new BadRequestException('Grade already exists for this student and assessment');
    }

    // Validate score
    if (gradeData.score < 0 || gradeData.score > assessment.maxScore) {
      throw new BadRequestException(`Score must be between 0 and ${assessment.maxScore}`);
    }

    const grade = await this.calculateGradeMetrics(gradeData, assessment, teacherId);
    const createdGrade = await this.gradeRepository.create(grade);

    // Record history
    await this.recordGradeHistory({
      gradeId: createdGrade.id,
      studentId: gradeData.studentId,
      assessmentId: gradeData.assessmentId,
      teacherId,
      action: 'created',
      newScore: gradeData.score,
      changedBy: teacherId,
      changedByRole: 'teacher',
    });

    return createdGrade;
  }

  async updateGrade(gradeId: string, teacherId: string, updateData: UpdateGradeDto): Promise<Grade> {
    const grade = await this.gradeRepository.findById(gradeId);

    if (!grade) {
      throw new NotFoundException('Grade not found');
    }

    if (grade.teacherId !== teacherId) {
      throw new ForbiddenException('You can only update your own grades');
    }

    const assessment = await this.assessmentRepository.findById(grade.assessmentId);
    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    // Validate new score if provided
    if (updateData.score !== undefined) {
      if (updateData.score < 0 || updateData.score > assessment.maxScore) {
        throw new BadRequestException(`Score must be between 0 and ${assessment.maxScore}`);
      }
    }

    const previousScore = grade.score;
    const previousFeedback = grade.feedback;

    const updatedGradeData = await this.calculateGradeMetrics({
      ...updateData,
      studentId: grade.studentId,
      assessmentId: grade.assessmentId,
      score: updateData.score ?? grade.score,
    }, assessment, teacherId);

    const updatedGrade = await this.gradeRepository.update(gradeId, {
      ...updatedGradeData,
      updatedAt: new Date(),
    });

    // Record history
    await this.recordGradeHistory({
      gradeId,
      studentId: grade.studentId,
      assessmentId: grade.assessmentId,
      teacherId,
      action: 'updated',
      previousScore,
      newScore: updateData.score ?? grade.score,
      previousFeedback,
      newFeedback: updateData.feedback,
      changedBy: teacherId,
      changedByRole: 'teacher',
    });

    return updatedGrade;
  }

  async bulkCreateGrades(teacherId: string, bulkData: BulkGradeDto): Promise<Grade[]> {
    const assessment = await this.assessmentRepository.findById(bulkData.assessmentId);

    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    await this.validateTeacherAccess(assessment.classId, teacherId);

    const createdGrades: Grade[] = [];

    for (const gradeData of bulkData.grades) {
      // Check if grade already exists
      const existingGrade = await this.gradeRepository.findByStudentAndAssessment(
        gradeData.studentId,
        bulkData.assessmentId
      );

      if (existingGrade) {
        continue; // Skip existing grades
      }

      // Validate score
      if (gradeData.score < 0 || gradeData.score > assessment.maxScore) {
        continue; // Skip invalid scores
      }

      const grade = await this.calculateGradeMetrics({
        ...gradeData,
        assessmentId: bulkData.assessmentId,
      }, assessment, teacherId);

      const createdGrade = await this.gradeRepository.create(grade);
      createdGrades.push(createdGrade);

      // Record history
      await this.recordGradeHistory({
        gradeId: createdGrade.id,
        studentId: gradeData.studentId,
        assessmentId: bulkData.assessmentId,
        teacherId,
        action: 'created',
        newScore: gradeData.score,
        changedBy: teacherId,
        changedByRole: 'teacher',
      });
    }

    return createdGrades;
  }

  async getStudentGrades(studentId: string, classId?: string): Promise<Grade[]> {
    if (classId) {
      return this.gradeRepository.findByStudentAndClass(studentId, classId);
    }
    return this.gradeRepository.findByStudentId(studentId);
  }

  async getAssessmentGrades(assessmentId: string, teacherId: string): Promise<Grade[]> {
    const assessment = await this.assessmentRepository.findById(assessmentId);

    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }

    await this.validateTeacherAccess(assessment.classId, teacherId);
    return this.gradeRepository.findByAssessmentId(assessmentId);
  }

  async getClassGrades(classId: string, teacherId: string): Promise<Grade[]> {
    await this.validateTeacherAccess(classId, teacherId);
    return this.gradeRepository.findByClassId(classId);
  }

  async excuseGrade(gradeId: string, teacherId: string, reason: string): Promise<Grade> {
    const grade = await this.gradeRepository.findById(gradeId);

    if (!grade) {
      throw new NotFoundException('Grade not found');
    }

    if (grade.teacherId !== teacherId) {
      throw new ForbiddenException('You can only excuse your own grades');
    }

    const updatedGrade = await this.gradeRepository.update(gradeId, {
      isExcused: true,
      excuseReason: reason,
      updatedAt: new Date(),
    });

    // Record history
    await this.recordGradeHistory({
      gradeId,
      studentId: grade.studentId,
      assessmentId: grade.assessmentId,
      teacherId,
      action: 'excused',
      reason,
      changedBy: teacherId,
      changedByRole: 'teacher',
    });

    return updatedGrade;
  }

  async getGradeHistory(gradeId: string, teacherId: string): Promise<GradeHistory[]> {
    const grade = await this.gradeRepository.findById(gradeId);

    if (!grade) {
      throw new NotFoundException('Grade not found');
    }

    if (grade.teacherId !== teacherId) {
      throw new ForbiddenException('You can only view history for your own grades');
    }

    return this.historyRepository.findByGradeId(gradeId);
  }

  private async calculateGradeMetrics(
    gradeData: CreateGradeDto | (UpdateGradeDto & { studentId: string; assessmentId: string; score: number }),
    assessment: Assessment,
    teacherId: string
  ): Promise<Partial<Grade>> {
    const percentage = (gradeData.score / assessment.maxScore) * 100;
    const letterGrade = this.calculateLetterGrade(percentage);

    // Check if submission is late
    let isLate = false;
    let latePenaltyApplied = 0;
    let adjustedScore = gradeData.score;

    if (assessment.submissionDeadline && gradeData.submissionDate) {
      isLate = new Date(gradeData.submissionDate) > assessment.submissionDeadline;

      if (isLate && assessment.latePenalty && !assessment.allowLateSubmission) {
        const daysLate = Math.ceil(
          (new Date(gradeData.submissionDate).getTime() - assessment.submissionDeadline.getTime()) /
          (1000 * 60 * 60 * 24)
        );
        latePenaltyApplied = assessment.latePenalty * daysLate;
        adjustedScore = Math.max(0, gradeData.score - (gradeData.score * latePenaltyApplied / 100));
      }
    }

    return {
      id: uuidv4(),
      studentId: gradeData.studentId,
      assessmentId: gradeData.assessmentId,
      classId: assessment.classId,
      teacherId,
      score: gradeData.score,
      maxScore: assessment.maxScore,
      percentage,
      letterGrade,
      feedback: gradeData.feedback,
      submissionDate: gradeData.submissionDate,
      gradedDate: new Date(),
      isLate,
      latePenaltyApplied: latePenaltyApplied > 0 ? latePenaltyApplied : undefined,
      adjustedScore: adjustedScore !== gradeData.score ? adjustedScore : undefined,
      isExcused: gradeData.isExcused || false,
      excuseReason: gradeData.excuseReason,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  private calculateLetterGrade(percentage: number): string {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
  }

  private async recordGradeHistory(historyData: CreateGradeHistoryDto): Promise<void> {
    const history: Partial<GradeHistory> = {
      id: uuidv4(),
      ...historyData,
      createdAt: new Date(),
    };

    await this.historyRepository.create(history);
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