import { Injectable, Inject, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Class } from '@domain/entities/education/Class';
import { ClassSession } from '@domain/entities/education/ClassSession';
import { ClassMaterial, CreateClassMaterialDto, UpdateClassMaterialDto } from '@domain/entities/education/ClassMaterial';
import { ClassNote, CreateClassNoteDto, UpdateClassNoteDto } from '@domain/entities/education/ClassNote';
import { Student } from '@domain/entities/education/Student';
import { Enrollment } from '@domain/entities/education/Enrollment';
import { IClassRepository } from '@domain/interfaces/repositories/education/class-repository.interface';
import { IClassSessionRepository } from '@domain/interfaces/repositories/education/class-session-repository.interface';
import { IClassMaterialRepository } from '@domain/interfaces/repositories/education/class-material-repository.interface';
import { IClassNoteRepository } from '@domain/interfaces/repositories/education/class-note-repository.interface';
import { IEnrollmentRepository } from '@domain/interfaces/repositories/education/enrollment-repository.interface';
import { v4 as uuidv4 } from 'uuid';

export interface TeacherClassInfo {
  class: Class;
  upcomingSessions: ClassSession[];
  totalStudents: number;
  recentNotes: ClassNote[];
  materialsCount: number;
}

export interface ClassRoster {
  class: Class;
  students: Student[];
  totalEnrolled: number;
  activeEnrolled: number;
}

@Injectable()
export class TeacherClassService {
  constructor(
    @Inject('IClassRepository') private readonly classRepository: IClassRepository,
    @Inject('IClassSessionRepository') private readonly sessionRepository: IClassSessionRepository,
    @Inject('IClassMaterialRepository') private readonly materialRepository: IClassMaterialRepository,
    @Inject('IClassNoteRepository') private readonly noteRepository: IClassNoteRepository,
    @Inject('IEnrollmentRepository') private readonly enrollmentRepository: IEnrollmentRepository,
  ) {}

  async getAssignedClasses(teacherId: string): Promise<TeacherClassInfo[]> {
    const classes = await this.classRepository.findByTeacherId(teacherId);

    const classInfos = await Promise.all(
      classes.map(async (classEntity) => {
        const [upcomingSessions, enrollmentResult, recentNotes, materials] = await Promise.all([
          this.getUpcomingSessions(classEntity.id, teacherId),
          this.enrollmentRepository.findByClassId(classEntity.id),
          this.noteRepository.findByClassAndTeacher(classEntity.id, teacherId),
          this.materialRepository.findByClassAndTeacher(classEntity.id, teacherId),
        ]);

        // Handle both array and object return types from enrollment repository
        const enrollments = Array.isArray(enrollmentResult) ? enrollmentResult : (enrollmentResult as any)?.enrollments || [];

        return {
          class: classEntity,
          upcomingSessions: upcomingSessions.slice(0, 3), // Next 3 sessions
          totalStudents: enrollments.length,
          recentNotes: recentNotes.slice(0, 3), // Latest 3 notes
          materialsCount: materials.length,
        };
      })
    );

    return classInfos;
  }

  async getClassDetails(classId: string, teacherId: string): Promise<Class> {
    const classEntity = await this.classRepository.findById(classId);

    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    await this.validateTeacherAccess(classId, teacherId);
    return classEntity;
  }

  async getClassRoster(classId: string, teacherId: string): Promise<ClassRoster> {
    await this.validateTeacherAccess(classId, teacherId);

    const [classEntity, enrollmentResult] = await Promise.all([
      this.classRepository.findById(classId),
      this.enrollmentRepository.findByClassId(classId),
    ]);

    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    // Handle both array and object return types from enrollment repository
    const enrollments = Array.isArray(enrollmentResult) ? enrollmentResult : (enrollmentResult as any)?.enrollments || [];

    const students = enrollments
      .filter(enrollment => enrollment.student)
      .map(enrollment => enrollment.student!);

    const activeEnrolled = enrollments
      .filter(enrollment => enrollment.status === 'active').length;

    return {
      class: classEntity,
      students,
      totalEnrolled: students.length,
      activeEnrolled,
    };
  }

  async getClassSchedule(classId: string, teacherId: string, startDate?: Date, endDate?: Date): Promise<ClassSession[]> {
    await this.validateTeacherAccess(classId, teacherId);

    // For simplicity, get all sessions and filter by teacher
    const allSessions = await this.sessionRepository.findByClassId(classId);

    let sessions = allSessions.filter(session =>
      session.teacherId === teacherId
    );

    if (startDate) {
      sessions = sessions.filter(session => new Date(session.startTime) >= startDate);
    }

    if (endDate) {
      sessions = sessions.filter(session => new Date(session.startTime) <= endDate);
    }

    return sessions.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }

  async getUpcomingSessions(classId: string, teacherId: string): Promise<ClassSession[]> {
    const now = new Date();
    const sessions = await this.getClassSchedule(classId, teacherId, now);

    return sessions.slice(0, 10); // Next 10 sessions
  }

  async createClassNote(teacherId: string, noteData: CreateClassNoteDto): Promise<ClassNote> {
    await this.validateTeacherAccess(noteData.classId, teacherId);

    const note: Partial<ClassNote> = {
      id: uuidv4(),
      ...noteData,
      teacherId,
      noteDate: noteData.noteDate || new Date(),
      isPrivate: noteData.isPrivate ?? true,
      priority: noteData.priority || 'medium',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return this.noteRepository.create(note);
  }

  async updateClassNote(noteId: string, teacherId: string, noteData: UpdateClassNoteDto): Promise<ClassNote> {
    const note = await this.noteRepository.findById(noteId);

    if (!note) {
      throw new NotFoundException('Class note not found');
    }

    if (note.teacherId !== teacherId) {
      throw new ForbiddenException('You can only update your own notes');
    }

    const updatedNote = await this.noteRepository.update(noteId, {
      ...noteData,
      updatedAt: new Date(),
    });

    return updatedNote;
  }

  async deleteClassNote(noteId: string, teacherId: string): Promise<void> {
    const note = await this.noteRepository.findById(noteId);

    if (!note) {
      throw new NotFoundException('Class note not found');
    }

    if (note.teacherId !== teacherId) {
      throw new ForbiddenException('You can only delete your own notes');
    }

    await this.noteRepository.delete(noteId);
  }

  async getClassNotes(classId: string, teacherId: string): Promise<ClassNote[]> {
    await this.validateTeacherAccess(classId, teacherId);
    return this.noteRepository.findByClassAndTeacher(classId, teacherId);
  }

  async createClassMaterial(teacherId: string, materialData: CreateClassMaterialDto): Promise<ClassMaterial> {
    await this.validateTeacherAccess(materialData.classId, teacherId);

    const material: Partial<ClassMaterial> = {
      id: uuidv4(),
      ...materialData,
      teacherId,
      uploadDate: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return this.materialRepository.create(material);
  }

  async updateClassMaterial(materialId: string, teacherId: string, materialData: UpdateClassMaterialDto): Promise<ClassMaterial> {
    const material = await this.materialRepository.findById(materialId);

    if (!material) {
      throw new NotFoundException('Class material not found');
    }

    if (material.teacherId !== teacherId) {
      throw new ForbiddenException('You can only update your own materials');
    }

    const updatedMaterial = await this.materialRepository.update(materialId, {
      ...materialData,
      updatedAt: new Date(),
    });

    return updatedMaterial;
  }

  async deleteClassMaterial(materialId: string, teacherId: string): Promise<void> {
    const material = await this.materialRepository.findById(materialId);

    if (!material) {
      throw new NotFoundException('Class material not found');
    }

    if (material.teacherId !== teacherId) {
      throw new ForbiddenException('You can only delete your own materials');
    }

    await this.materialRepository.delete(materialId);
  }

  async getClassMaterials(classId: string, teacherId: string): Promise<ClassMaterial[]> {
    await this.validateTeacherAccess(classId, teacherId);
    return this.materialRepository.findByClassAndTeacher(classId, teacherId);
  }

  async getTeacherMaterials(teacherId: string, filters?: {
    category?: string;
    tags?: string[];
    page?: number;
    limit?: number;
  }): Promise<{ materials: ClassMaterial[]; total: number }> {
    return this.materialRepository.findAll({
      teacherId,
      ...filters,
    });
  }

  async getTeacherNotes(teacherId: string, filters?: {
    type?: string;
    priority?: string;
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ notes: ClassNote[]; total: number }> {
    return this.noteRepository.findAll({
      teacherId,
      ...filters,
    });
  }

  private async validateTeacherAccess(classId: string, teacherId: string): Promise<void> {
    // Check if teacher is assigned to this class
    const classEntity = await this.classRepository.findById(classId);

    if (!classEntity) {
      throw new NotFoundException('Class not found');
    }

    // Check if teacher is the main teacher
    if (classEntity.teacherId === teacherId) {
      return;
    }

    // Check if teacher has any sessions in this class
    const sessions = await this.sessionRepository.findByClassId(classId);
    const hasSession = sessions.some(session => session.teacherId === teacherId);

    if (!hasSession) {
      throw new ForbiddenException('You do not have access to this class');
    }
  }
}