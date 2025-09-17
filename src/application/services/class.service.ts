import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { Class } from '@domain/entities/education/Class';
import { ClassSession } from '@domain/entities/education/ClassSession';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { ICourseRepository } from '@domain/interfaces/repositories/education/course-repository.interface';
import { ClassDomainService } from '@domain/services/education/class-domain.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ClassService {
  constructor(
    @Inject('IClassRepository') private readonly classRepository: IClassRepository,
    @Inject('IClassSessionRepository') private readonly sessionRepository: IClassSessionRepository,
    @Inject('ICourseRepository') private readonly courseRepository: ICourseRepository,
    private readonly classDomainService: ClassDomainService,
  ) {}

  async createClass(classData: Partial<Class>): Promise<Class> {
    // Validate course exists
    const course = await this.courseRepository.findById(classData.courseId!);
    if (!course) {
      throw new Error('Course not found');
    }

    // Check for existing class with same name or code
    const existingClass = classData.name
      ? await this.findClassByName(classData.name)
      : null;

    const lastClassCode = await this.getLastClassCode();

    const classEntity = this.classDomainService.createClassEntity(
      classData,
      existingClass,
      course.courseCode,
      lastClassCode,
    );

    const createdClass = await this.classRepository.create(classEntity);

    // Create initial sessions if requested
    if (classData.schedule) {
      await this.generateClassSessions(createdClass);
    }

    return createdClass;
  }

  async findClassById(id: string): Promise<Class | null> {
    return await this.classRepository.findById(id);
  }

  async findClassByCode(classCode: string): Promise<Class | null> {
    return await this.classRepository.findByClassCode(classCode);
  }

  async findAllClasses(filters?: {
    courseId?: string;
    teacherId?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ classes: Class[]; total: number }> {
    return await this.classRepository.findAll(filters);
  }

  async updateClass(id: string, updateData: Partial<Class>): Promise<Class> {
    const existingClass = await this.classRepository.findById(id);
    if (!existingClass) {
      throw new NotFoundException('Class not found');
    }

    // Validate status transitions
    if (updateData.status && updateData.status !== existingClass.status) {
      if (!this.classDomainService.canChangeStatus(existingClass.status, updateData.status)) {
        throw new BadRequestException(`Cannot change status from ${existingClass.status} to ${updateData.status}`);
      }
    }

    // Validate schedule changes if class is active
    if (updateData.schedule && existingClass.status === 'active') {
      throw new BadRequestException('Cannot change schedule of active class');
    }

    const updatedData = {
      ...updateData,
      updatedAt: new Date(),
    };

    return await this.classRepository.update(id, updatedData);
  }

  async deleteClass(id: string): Promise<void> {
    const existingClass = await this.classRepository.findById(id);
    if (!existingClass) {
      throw new NotFoundException('Class not found');
    }

    if (existingClass.status === 'active') {
      throw new BadRequestException('Cannot delete active class');
    }

    // Delete associated sessions
    const sessions = await this.sessionRepository.findByClassId(id);
    for (const session of sessions) {
      await this.sessionRepository.delete(session.id);
    }

    await this.classRepository.delete(id);
  }

  // Session Management
  async createClassSession(sessionData: {
    classId: string;
    teacherId: string;
    sessionDate: Date;
    startTime: string;
    endTime: string;
    room?: string;
    topic?: string;
    materials?: string[];
    notes?: string;
  }): Promise<ClassSession> {
    // Validate class exists
    const classEntity = await this.classRepository.findById(sessionData.classId);
    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    // Check for teacher conflicts
    const conflicts = await this.sessionRepository.findConflictingSessions(
      sessionData.teacherId,
      sessionData.sessionDate,
      sessionData.startTime,
      sessionData.endTime,
    );

    if (conflicts.length > 0) {
      throw new Error('Teacher has conflicting sessions at this time');
    }

    const session: Partial<ClassSession> = {
      id: 'session-' + uuidv4(),
      classId: sessionData.classId,
      teacherId: sessionData.teacherId,
      sessionDate: sessionData.sessionDate,
      startTime: sessionData.startTime,
      endTime: sessionData.endTime,
      room: sessionData.room || classEntity.room,
      topic: sessionData.topic,
      materials: sessionData.materials || [],
      status: 'scheduled',
      notes: sessionData.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return await this.sessionRepository.create(session);
  }

  async updateClassSession(id: string, updateData: Partial<ClassSession>): Promise<ClassSession> {
    const existingSession = await this.sessionRepository.findById(id);
    if (!existingSession) {
      throw new Error('Session not found');
    }

    // Check for conflicts if time or teacher changes
    if ((updateData.teacherId && updateData.teacherId !== existingSession.teacherId) ||
        updateData.sessionDate || updateData.startTime || updateData.endTime) {
      const teacherId = updateData.teacherId || existingSession.teacherId;
      const sessionDate = updateData.sessionDate || existingSession.sessionDate;
      const startTime = updateData.startTime || existingSession.startTime;
      const endTime = updateData.endTime || existingSession.endTime;

      const conflicts = await this.sessionRepository.findConflictingSessions(
        teacherId,
        sessionDate,
        startTime,
        endTime,
        id, // Exclude current session
      );

      if (conflicts.length > 0) {
        throw new BadRequestException('Teacher has conflicting sessions at this time');
      }
    }

    const updatedData = {
      ...updateData,
      updatedAt: new Date(),
    };

    return await this.sessionRepository.update(id, updatedData);
  }

  async deleteClassSession(id: string): Promise<void> {
    const existingSession = await this.sessionRepository.findById(id);
    if (!existingSession) {
      throw new Error('Session not found');
    }

    if (existingSession.status === 'completed') {
      throw new Error('Cannot delete completed session');
    }

    await this.sessionRepository.delete(id);
  }

  async getClassSessions(classId: string): Promise<ClassSession[]> {
    return await this.sessionRepository.findByClassId(classId);
  }

  async getTeacherSessions(teacherId: string): Promise<ClassSession[]> {
    return await this.sessionRepository.findByTeacherId(teacherId);
  }

  async getTeacherUpcomingSessions(teacherId: string, days: number = 7): Promise<ClassSession[]> {
    return await this.sessionRepository.findUpcomingSessions(teacherId, days);
  }

  // Teacher Availability
  async checkTeacherAvailability(
    teacherId: string,
    sessionDate: Date,
    startTime: string,
    endTime: string,
  ): Promise<{ available: boolean; conflicts: ClassSession[] }> {
    const conflicts = await this.sessionRepository.findConflictingSessions(
      teacherId,
      sessionDate,
      startTime,
      endTime,
    );

    return {
      available: conflicts.length === 0,
      conflicts,
    };
  }

  async getTeacherAvailabilityReport(
    teacherId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<{
    totalSessions: number;
    scheduledSessions: ClassSession[];
    busyDays: string[];
    availabilityPercentage: number;
  }> {
    const sessions = await this.sessionRepository.findByTeacherAndDateRange(
      teacherId,
      startDate,
      endDate,
    );

    const busyDays = [...new Set(sessions.map(session =>
      session.sessionDate.toISOString().split('T')[0]
    ))];

    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const availabilityPercentage = Math.round(((totalDays - busyDays.length) / totalDays) * 100);

    return {
      totalSessions: sessions.length,
      scheduledSessions: sessions,
      busyDays,
      availabilityPercentage,
    };
  }

  // Capacity Management
  async getClassCapacity(classId: string): Promise<{
    current: number;
    max: number;
    available: number;
    capacityPercentage: number;
    isFull: boolean;
  }> {
    const classEntity = await this.classRepository.findById(classId);
    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    return this.classDomainService.calculateCapacity(
      classEntity.currentStudents,
      classEntity.maxStudents,
    );
  }

  async updateClassCapacity(classId: string, currentStudents: number): Promise<Class> {
    const classEntity = await this.classRepository.findById(classId);
    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    if (currentStudents < 0) {
      throw new Error('Current students cannot be negative');
    }

    if (currentStudents > classEntity.maxStudents) {
      throw new Error('Current students cannot exceed maximum capacity');
    }

    return await this.classRepository.update(classId, {
      currentStudents,
      updatedAt: new Date(),
    });
  }

  // Helper methods
  private async findClassByName(name: string): Promise<Class | null> {
    const result = await this.classRepository.findAll({ page: 1, limit: 1 });
    return result.classes.find(c => c.name === name) || null;
  }

  private async getLastClassCode(): Promise<string | undefined> {
    const result = await this.classRepository.findAll({ page: 1, limit: 1 });
    return result.classes.length > 0 ? result.classes[0].classCode : undefined;
  }

  private async generateClassSessions(classEntity: Class): Promise<void> {
    // Generate sessions based on class schedule from start to end date
    const sessions: Partial<ClassSession>[] = [];
    const currentDate = new Date(classEntity.startDate);
    const endDate = new Date(classEntity.endDate);

    while (currentDate <= endDate) {
      const dayOfWeek = currentDate.getDay();

      if (classEntity.schedule.dayOfWeek.includes(dayOfWeek)) {
        sessions.push({
          id: 'session-' + uuidv4(),
          classId: classEntity.id,
          teacherId: classEntity.teacherId,
          sessionDate: new Date(currentDate),
          startTime: classEntity.schedule.startTime,
          endTime: classEntity.schedule.endTime,
          room: classEntity.room,
          status: 'scheduled',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Create all sessions
    for (const session of sessions) {
      await this.sessionRepository.create(session);
    }
  }
}