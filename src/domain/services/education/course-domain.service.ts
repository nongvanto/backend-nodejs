import { v4 as uuidv4 } from 'uuid';
import { Course } from '@domain/entities/education/Course';

/**
 * Domain Service for Course Business Logic
 * Contains pure business rules and logic
 */
export class CourseDomainService {
  /**
   * Business Logic: Generate course ID
   * @returns Generated course ID
   */
  generateCourseId(): string {
    return 'course-' + uuidv4();
  }

  /**
   * Business Logic: Generate course code
   * @param courseType - Course type
   * @param level - Course level
   * @param lastCourseCode - Last course code from repository
   * @returns Generated course code
   */
  generateCourseCode(courseType: string, level: string, lastCourseCode?: string): string {
    const typePrefix = this.getCourseTypePrefix(courseType);
    const levelPrefix = this.getLevelPrefix(level);

    if (!lastCourseCode) {
      return `${typePrefix}${levelPrefix}001`;
    }

    // Extract number from last code and increment
    const lastNumber = parseInt(lastCourseCode.slice(-3), 10);
    const nextNumber = (lastNumber + 1).toString().padStart(3, '0');

    return `${typePrefix}${levelPrefix}${nextNumber}`;
  }

  /**
   * Business Logic: Get course type prefix
   * @param courseType - Course type
   */
  private getCourseTypePrefix(courseType: string): string {
    const prefixes: Record<string, string> = {
      'TOEIC': 'TO',
      'IELTS': 'IE',
      'General English': 'GE',
      'Business English': 'BE'
    };

    return prefixes[courseType] || 'GE';
  }

  /**
   * Business Logic: Get level prefix
   * @param level - Course level
   */
  private getLevelPrefix(level: string): string {
    const prefixes: Record<string, string> = {
      'Beginner': 'B',
      'Elementary': 'E',
      'Intermediate': 'I',
      'Upper-Intermediate': 'U',
      'Advanced': 'A'
    };

    return prefixes[level] || 'B';
  }

  /**
   * Business Logic: Validate course creation data
   * @param courseData - Course data to validate
   */
  validateCourseCreation(courseData: Partial<Course>): void {
    if (!courseData.name || courseData.name.trim() === '') {
      throw new Error('Course name is required');
    }

    if (!courseData.courseType) {
      throw new Error('Course type is required');
    }

    if (!courseData.level) {
      throw new Error('Course level is required');
    }

    if (!courseData.duration || courseData.duration <= 0) {
      throw new Error('Course duration must be greater than 0');
    }

    if (!courseData.maxStudents || courseData.maxStudents <= 0) {
      throw new Error('Max students must be greater than 0');
    }

    if (!courseData.basePrice || courseData.basePrice <= 0) {
      throw new Error('Base price must be greater than 0');
    }

    if (!this.isValidCourseType(courseData.courseType)) {
      throw new Error('Invalid course type');
    }

    if (!this.isValidLevel(courseData.level)) {
      throw new Error('Invalid course level');
    }
  }

  /**
   * Business Logic: Validate course type
   * @param courseType - Course type to validate
   */
  isValidCourseType(courseType: string): boolean {
    const validTypes = ['TOEIC', 'IELTS', 'General English', 'Business English'];
    return validTypes.includes(courseType);
  }

  /**
   * Business Logic: Validate course level
   * @param level - Course level to validate
   */
  isValidLevel(level: string): boolean {
    const validLevels = ['Beginner', 'Elementary', 'Intermediate', 'Upper-Intermediate', 'Advanced'];
    return validLevels.includes(level);
  }

  /**
   * Business Logic: Check if course can be created
   * @param existingCourse - Existing course check result
   */
  canCreateCourse(existingCourse: Course | null): boolean {
    return !existingCourse;
  }

  /**
   * Business Logic: Calculate course price with discount
   * @param basePrice - Course base price
   * @param discountPercentage - Discount percentage (0-100)
   */
  calculateDiscountedPrice(basePrice: number, discountPercentage: number): number {
    if (discountPercentage < 0 || discountPercentage > 100) {
      throw new Error('Discount percentage must be between 0 and 100');
    }

    return basePrice * (1 - discountPercentage / 100);
  }

  /**
   * Business Logic: Check if course level progression is valid
   * @param currentLevel - Current course level
   * @param nextLevel - Next course level
   */
  isValidLevelProgression(currentLevel: string, nextLevel: string): boolean {
    const levelOrder = ['Beginner', 'Elementary', 'Intermediate', 'Upper-Intermediate', 'Advanced'];
    const currentIndex = levelOrder.indexOf(currentLevel);
    const nextIndex = levelOrder.indexOf(nextLevel);

    return currentIndex >= 0 && nextIndex >= 0 && nextIndex > currentIndex;
  }

  /**
   * Business Logic: Create course entity with validation
   * @param courseData - Course creation data
   * @param existingCourse - Existing course check result
   * @param lastCourseCode - Last course code for generation
   * @returns Course entity ready for persistence
   */
  createCourseEntity(
    courseData: Partial<Course>,
    existingCourse: Course | null,
    lastCourseCode?: string,
  ): Course {
    this.validateCourseCreation(courseData);

    if (!this.canCreateCourse(existingCourse)) {
      throw new Error('Course already exists with this name or code');
    }

    const newCourse: Course = {
      id: this.generateCourseId(),
      courseCode: this.generateCourseCode(courseData.courseType!, courseData.level!, lastCourseCode),
      name: courseData.name!,
      description: courseData.description,
      courseType: courseData.courseType as Course['courseType'],
      level: courseData.level as Course['level'],
      duration: courseData.duration!,
      maxStudents: courseData.maxStudents!,
      basePrice: courseData.basePrice!,
      materials: courseData.materials || [],
      objectives: courseData.objectives || [],
      isActive: courseData.isActive !== false, // Default to true
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return newCourse;
  }

  /**
   * Business Logic: Calculate estimated completion time
   * @param duration - Course duration in hours
   * @param hoursPerWeek - Hours per week
   */
  calculateEstimatedCompletion(duration: number, hoursPerWeek: number): number {
    if (hoursPerWeek <= 0) {
      throw new Error('Hours per week must be greater than 0');
    }

    return Math.ceil(duration / hoursPerWeek);
  }
}