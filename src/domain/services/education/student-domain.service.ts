import { v4 as uuidv4 } from 'uuid';
import { Student } from '@domain/entities/education/Student';

/**
 * Domain Service for Student Business Logic
 * Contains pure business rules and logic
 */
export class StudentDomainService {
  /**
   * Business Logic: Generate student ID
   * @returns Generated student ID
   */
  generateStudentId(): string {
    return 'student-' + uuidv4();
  }

  /**
   * Business Logic: Generate student code
   * @param lastStudentCode - Last student code from repository
   * @returns Generated student code
   */
  generateStudentCode(lastStudentCode?: string): string {
    const prefix = 'STU';
    const year = new Date().getFullYear().toString().slice(-2);

    if (!lastStudentCode) {
      return `${prefix}${year}001`;
    }

    // Extract number from last code and increment
    const lastNumber = parseInt(lastStudentCode.slice(-3), 10);
    const nextNumber = (lastNumber + 1).toString().padStart(3, '0');

    return `${prefix}${year}${nextNumber}`;
  }

  /**
   * Business Logic: Validate student creation data
   * @param studentData - Student data to validate
   */
  validateStudentCreation(studentData: Partial<Student>): void {
    if (!studentData.name || studentData.name.trim() === '') {
      throw new Error('Student name is required');
    }

    if (!studentData.lastname || studentData.lastname.trim() === '') {
      throw new Error('Student last name is required');
    }

    if (studentData.email && !this.isEmailValid(studentData.email)) {
      throw new Error('Invalid email format');
    }

    if (studentData.phone && !this.isPhoneValid(studentData.phone)) {
      throw new Error('Invalid phone format');
    }
  }

  /**
   * Business Logic: Validate email format
   * @param email - Email to validate
   */
  isEmailValid(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Business Logic: Validate phone format
   * @param phone - Phone to validate
   */
  isPhoneValid(phone: string): boolean {
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,15}$/;
    return phoneRegex.test(phone);
  }

  /**
   * Business Logic: Check if student can be created
   * @param existingStudent - Existing student check result
   */
  canCreateStudent(existingStudent: Student | null): boolean {
    return !existingStudent;
  }

  /**
   * Business Logic: Check if student status change is valid
   * @param currentStatus - Current student status
   * @param newStatus - New student status
   */
  canChangeStatus(currentStatus: string, newStatus: string): boolean {
    const validTransitions: Record<string, string[]> = {
      'active': ['inactive', 'graduated', 'dropped'],
      'inactive': ['active', 'dropped'],
      'graduated': [], // Cannot change from graduated
      'dropped': ['active'] // Can re-enroll
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }

  /**
   * Business Logic: Create student entity with validation
   * @param studentData - Student creation data
   * @param existingStudent - Existing student check result
   * @param lastStudentCode - Last student code for generation
   * @returns Student entity ready for persistence
   */
  createStudentEntity(
    studentData: Partial<Student>,
    existingStudent: Student | null,
    lastStudentCode?: string,
  ): Student {
    this.validateStudentCreation(studentData);

    if (!this.canCreateStudent(existingStudent)) {
      throw new Error('Student already exists with this email or student code');
    }

    const newStudent: Student = {
      id: this.generateStudentId(),
      studentCode: this.generateStudentCode(lastStudentCode),
      name: studentData.name!,
      lastname: studentData.lastname!,
      email: studentData.email,
      phone: studentData.phone,
      dateOfBirth: studentData.dateOfBirth,
      address: studentData.address,
      emergencyContact: studentData.emergencyContact,
      emergencyPhone: studentData.emergencyPhone,
      enrollmentDate: studentData.enrollmentDate || new Date(),
      status: 'active',
      notes: studentData.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return newStudent;
  }

  /**
   * Business Logic: Calculate student age
   * @param dateOfBirth - Student's date of birth
   */
  calculateAge(dateOfBirth: Date): number {
    const today = new Date();
    let age = today.getFullYear() - dateOfBirth.getFullYear();
    const monthDiff = today.getMonth() - dateOfBirth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
      age--;
    }

    return age;
  }
}