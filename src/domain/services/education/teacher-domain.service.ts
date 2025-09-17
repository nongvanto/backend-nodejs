import { v4 as uuidv4 } from 'uuid';
import { Teacher } from '@domain/entities/education/Teacher';

/**
 * Domain Service for Teacher Business Logic
 * Contains pure business rules and logic
 */
export class TeacherDomainService {
  /**
   * Business Logic: Generate teacher ID
   * @returns Generated teacher ID
   */
  generateTeacherId(): string {
    return 'teacher-' + uuidv4();
  }

  /**
   * Business Logic: Generate teacher code
   * @param lastTeacherCode - Last teacher code from repository
   * @returns Generated teacher code
   */
  generateTeacherCode(lastTeacherCode?: string): string {
    const prefix = 'TCH';
    const year = new Date().getFullYear().toString().slice(-2);

    if (!lastTeacherCode) {
      return `${prefix}${year}001`;
    }

    // Extract number from last code and increment
    const lastNumber = parseInt(lastTeacherCode.slice(-3), 10);
    const nextNumber = (lastNumber + 1).toString().padStart(3, '0');

    return `${prefix}${year}${nextNumber}`;
  }

  /**
   * Business Logic: Validate teacher creation data
   * @param teacherData - Teacher data to validate
   */
  validateTeacherCreation(teacherData: Partial<Teacher>): void {
    if (!teacherData.authId || teacherData.authId.trim() === '') {
      throw new Error('Auth ID is required for teacher');
    }

    if (!teacherData.specializations || teacherData.specializations.length === 0) {
      throw new Error('At least one specialization is required');
    }

    if (teacherData.hourlyRate && teacherData.hourlyRate < 0) {
      throw new Error('Hourly rate cannot be negative');
    }

    if (teacherData.experience && teacherData.experience < 0) {
      throw new Error('Experience cannot be negative');
    }
  }

  /**
   * Business Logic: Check if teacher can be created
   * @param existingTeacher - Existing teacher check result
   */
  canCreateTeacher(existingTeacher: Teacher | null): boolean {
    return !existingTeacher;
  }

  /**
   * Business Logic: Check if teacher can teach specific course type
   * @param teacher - Teacher to check
   * @param courseType - Course type to validate
   */
  canTeachCourseType(teacher: Teacher, courseType: string): boolean {
    if (!teacher.isActive) {
      return false;
    }

    // Check if teacher has exact specialization for this course type
    return teacher.specializations.some(spec =>
      spec.toLowerCase() === courseType.toLowerCase() ||
      spec.toLowerCase() === 'all'
    );
  }

  /**
   * Business Logic: Validate specializations
   * @param specializations - Specializations to validate
   */
  validateSpecializations(specializations: string[]): boolean {
    const validSpecializations = [
      'TOEIC',
      'IELTS',
      'General English',
      'Business English',
      'Academic English',
      'Conversation',
      'Grammar',
      'Writing',
      'Speaking',
      'Listening',
      'Reading'
    ];

    return specializations.every(spec =>
      validSpecializations.some(valid =>
        valid.toLowerCase() === spec.toLowerCase()
      )
    );
  }

  /**
   * Business Logic: Create teacher entity with validation
   * @param teacherData - Teacher creation data
   * @param existingTeacher - Existing teacher check result
   * @param lastTeacherCode - Last teacher code for generation
   * @returns Teacher entity ready for persistence
   */
  createTeacherEntity(
    teacherData: Partial<Teacher>,
    existingTeacher: Teacher | null,
    lastTeacherCode?: string,
  ): Teacher {
    this.validateTeacherCreation(teacherData);

    if (!this.canCreateTeacher(existingTeacher)) {
      throw new Error('Teacher already exists for this auth ID');
    }

    if (!this.validateSpecializations(teacherData.specializations!)) {
      throw new Error('Invalid specializations provided');
    }

    const newTeacher: Teacher = {
      id: this.generateTeacherId(),
      authId: teacherData.authId!,
      teacherCode: this.generateTeacherCode(lastTeacherCode),
      specializations: teacherData.specializations!,
      qualifications: teacherData.qualifications || [],
      experience: teacherData.experience || 0,
      bio: teacherData.bio,
      hourlyRate: teacherData.hourlyRate,
      isActive: teacherData.isActive !== false, // Default to true
      hireDate: teacherData.hireDate || new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return newTeacher;
  }

  /**
   * Business Logic: Calculate teacher workload capacity
   * @param currentClasses - Number of current active classes
   * @param maxClasses - Maximum classes allowed (default 6)
   */
  calculateWorkloadCapacity(currentClasses: number, maxClasses: number = 6): {
    currentLoad: number;
    capacity: number;
    canTakeMore: boolean;
    availableSlots: number;
  } {
    const capacity = (currentClasses / maxClasses) * 100;
    const availableSlots = Math.max(0, maxClasses - currentClasses);

    return {
      currentLoad: currentClasses,
      capacity: Math.round(capacity),
      canTakeMore: currentClasses < maxClasses,
      availableSlots
    };
  }

  /**
   * Business Logic: Check if teacher is available for new assignments
   * @param teacher - Teacher to check
   * @param currentClasses - Number of current active classes
   */
  isAvailableForAssignment(teacher: Teacher, currentClasses: number): boolean {
    return teacher.isActive && currentClasses < 6; // Max 6 classes per teacher
  }
}