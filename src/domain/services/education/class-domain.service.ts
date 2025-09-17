import { v4 as uuidv4 } from 'uuid';
import { Class } from '@domain/entities/education/Class';

/**
 * Domain Service for Class Business Logic
 * Contains pure business rules and logic
 */
export class ClassDomainService {
  /**
   * Business Logic: Generate class ID
   * @returns Generated class ID
   */
  generateClassId(): string {
    return 'class-' + uuidv4();
  }

  /**
   * Business Logic: Generate class code
   * @param courseCode - Course code
   * @param lastClassCode - Last class code from repository
   * @returns Generated class code
   */
  generateClassCode(courseCode: string, lastClassCode?: string): string {
    const prefix = courseCode.slice(0, 4); // Take first 4 characters of course code
    const year = new Date().getFullYear().toString().slice(-2);

    if (!lastClassCode) {
      return `${prefix}${year}01`;
    }

    // Extract number from last code and increment
    const lastNumber = parseInt(lastClassCode.slice(-2), 10);
    const nextNumber = (lastNumber + 1).toString().padStart(2, '0');

    return `${prefix}${year}${nextNumber}`;
  }

  /**
   * Business Logic: Validate class creation data
   * @param classData - Class data to validate
   */
  validateClassCreation(classData: Partial<Class>): void {
    if (!classData.name || classData.name.trim() === '') {
      throw new Error('Class name is required');
    }

    if (!classData.courseId) {
      throw new Error('Course ID is required');
    }

    if (!classData.teacherId) {
      throw new Error('Teacher ID is required');
    }

    if (!classData.schedule) {
      throw new Error('Class schedule is required');
    }

    if (!classData.startDate) {
      throw new Error('Start date is required');
    }

    if (!classData.endDate) {
      throw new Error('End date is required');
    }

    if (!classData.maxStudents || classData.maxStudents <= 0) {
      throw new Error('Max students must be greater than 0');
    }

    this.validateSchedule(classData.schedule);
    this.validateDateRange(classData.startDate, classData.endDate);
  }

  /**
   * Business Logic: Validate class schedule
   * @param schedule - Schedule to validate
   */
  validateSchedule(schedule: any): void {
    if (
      !schedule.dayOfWeek ||
      !Array.isArray(schedule.dayOfWeek) ||
      schedule.dayOfWeek.length === 0
    ) {
      throw new Error('Days of week are required');
    }

    if (!schedule.startTime || !schedule.endTime) {
      throw new Error('Start time and end time are required');
    }

    // Validate day of week values (0-6)
    const invalidDays = schedule.dayOfWeek.filter(
      (day: number) => day < 0 || day > 6,
    );
    if (invalidDays.length > 0) {
      throw new Error(
        'Invalid day of week values. Must be 0-6 (Sunday-Saturday)',
      );
    }

    // Validate time format (HH:mm)
    const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
    if (
      !timeRegex.test(schedule.startTime) ||
      !timeRegex.test(schedule.endTime)
    ) {
      throw new Error(
        'Invalid time format. Use HH:mm format with two-digit hours',
      );
    }

    // Validate time logic
    if (schedule.startTime >= schedule.endTime) {
      throw new Error('Start time must be before end time');
    }
  }

  /**
   * Business Logic: Validate date range
   * @param startDate - Start date
   * @param endDate - End date
   */
  validateDateRange(startDate: Date, endDate: Date): void {
    if (startDate >= endDate) {
      throw new Error('Start date must be before end date');
    }

    // Check if start date is not in the past (allow same day)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);

    if (start < today) {
      throw new Error('Start date cannot be in the past');
    }
  }

  /**
   * Business Logic: Check if class can be created
   * @param existingClass - Existing class check result
   */
  canCreateClass(existingClass: Class | null): boolean {
    return !existingClass;
  }

  /**
   * Business Logic: Check if teacher is available for schedule
   * @param teacherSchedule - Teacher's existing schedule
   * @param newSchedule - New class schedule
   */
  isTeacherAvailable(teacherSchedule: any[], newSchedule: any): boolean {
    return !teacherSchedule.some((existing) =>
      this.hasScheduleConflict(existing, newSchedule),
    );
  }

  /**
   * Business Logic: Check schedule conflict
   * @param schedule1 - First schedule
   * @param schedule2 - Second schedule
   */
  hasScheduleConflict(schedule1: any, schedule2: any): boolean {
    // Check if any days overlap
    const daysOverlap = schedule1.dayOfWeek.some((day: number) =>
      schedule2.dayOfWeek.includes(day),
    );

    if (!daysOverlap) {
      return false;
    }

    // Check time overlap
    return this.hasTimeOverlap(
      schedule1.startTime,
      schedule1.endTime,
      schedule2.startTime,
      schedule2.endTime,
    );
  }

  /**
   * Business Logic: Check time overlap
   * @param start1 - First schedule start time
   * @param end1 - First schedule end time
   * @param start2 - Second schedule start time
   * @param end2 - Second schedule end time
   */
  hasTimeOverlap(
    start1: string,
    end1: string,
    start2: string,
    end2: string,
  ): boolean {
    return start1 < end2 && start2 < end1;
  }

  /**
   * Business Logic: Calculate class capacity
   * @param currentStudents - Current number of students
   * @param maxStudents - Maximum number of students
   */
  calculateCapacity(
    currentStudents: number,
    maxStudents: number,
  ): {
    current: number;
    max: number;
    available: number;
    capacityPercentage: number;
    isFull: boolean;
  } {
    const available = Math.max(0, maxStudents - currentStudents);
    const capacityPercentage = (currentStudents / maxStudents) * 100;

    return {
      current: currentStudents,
      max: maxStudents,
      available,
      capacityPercentage: Math.round(capacityPercentage),
      isFull: currentStudents >= maxStudents,
    };
  }

  /**
   * Business Logic: Create class entity with validation
   * @param classData - Class creation data
   * @param existingClass - Existing class check result
   * @param courseCode - Course code for class code generation
   * @param lastClassCode - Last class code for generation
   * @returns Class entity ready for persistence
   */
  createClassEntity(
    classData: Partial<Class>,
    existingClass: Class | null,
    courseCode: string,
    lastClassCode?: string,
  ): Class {
    this.validateClassCreation(classData);

    if (!this.canCreateClass(existingClass)) {
      throw new Error('Class already exists with this name or code');
    }

    const newClass: Class = {
      id: this.generateClassId(),
      classCode: this.generateClassCode(courseCode, lastClassCode),
      courseId: classData.courseId!,
      teacherId: classData.teacherId!,
      name: classData.name!,
      schedule: classData.schedule!,
      startDate: classData.startDate!,
      endDate: classData.endDate!,
      maxStudents: classData.maxStudents!,
      currentStudents: 0, // Always start with 0
      room: classData.room,
      status: 'planned', // Default status
      notes: classData.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return newClass;
  }

  /**
   * Business Logic: Check if class can change status
   * @param currentStatus - Current class status
   * @param newStatus - New class status
   */
  canChangeStatus(currentStatus: string, newStatus: string): boolean {
    const validTransitions: Record<string, string[]> = {
      planned: ['active', 'cancelled'],
      active: ['completed', 'cancelled'],
      completed: [], // Cannot change from completed
      cancelled: ['planned'], // Can reschedule
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }
}
