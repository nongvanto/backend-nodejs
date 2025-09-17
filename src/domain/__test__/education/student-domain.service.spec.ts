import { StudentDomainService } from '@domain/services/education/student-domain.service';
import { Student } from '@domain/entities/education/Student';
import { faker } from '@faker-js/faker';

describe('StudentDomainService', () => {
  let service: StudentDomainService;

  beforeEach(() => {
    service = new StudentDomainService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateStudentId', () => {
    it('should generate student ID with correct prefix', () => {
      const id = service.generateStudentId();
      expect(id).toMatch(/^student-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it('should generate unique IDs', () => {
      const id1 = service.generateStudentId();
      const id2 = service.generateStudentId();
      expect(id1).not.toBe(id2);
    });
  });

  describe('generateStudentCode', () => {
    it('should generate first student code correctly', () => {
      const year = new Date().getFullYear().toString().slice(-2);
      const code = service.generateStudentCode();
      expect(code).toBe(`STU${year}001`);
    });

    it('should increment student code correctly', () => {
      const year = new Date().getFullYear().toString().slice(-2);
      const lastCode = `STU${year}005`;
      const code = service.generateStudentCode(lastCode);
      expect(code).toBe(`STU${year}006`);
    });
  });

  describe('validateStudentCreation', () => {
    it('should validate correct student data', () => {
      const studentData = {
        name: 'John',
        lastname: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890'
      };
      expect(() => service.validateStudentCreation(studentData)).not.toThrow();
    });

    it('should throw error for missing name', () => {
      const studentData = { lastname: 'Doe' };
      expect(() => service.validateStudentCreation(studentData)).toThrow('Student name is required');
    });

    it('should throw error for missing lastname', () => {
      const studentData = { name: 'John' };
      expect(() => service.validateStudentCreation(studentData)).toThrow('Student last name is required');
    });

    it('should throw error for invalid email', () => {
      const studentData = {
        name: 'John',
        lastname: 'Doe',
        email: 'invalid-email'
      };
      expect(() => service.validateStudentCreation(studentData)).toThrow('Invalid email format');
    });

    it('should throw error for invalid phone', () => {
      const studentData = {
        name: 'John',
        lastname: 'Doe',
        phone: '123'
      };
      expect(() => service.validateStudentCreation(studentData)).toThrow('Invalid phone format');
    });
  });

  describe('isEmailValid', () => {
    it('should validate correct email formats', () => {
      expect(service.isEmailValid('test@example.com')).toBe(true);
      expect(service.isEmailValid('user.name@domain.co.uk')).toBe(true);
    });

    it('should reject invalid email formats', () => {
      expect(service.isEmailValid('invalid-email')).toBe(false);
      expect(service.isEmailValid('@domain.com')).toBe(false);
      expect(service.isEmailValid('user@')).toBe(false);
    });
  });

  describe('isPhoneValid', () => {
    it('should validate correct phone formats', () => {
      expect(service.isPhoneValid('+1234567890')).toBe(true);
      expect(service.isPhoneValid('(123) 456-7890')).toBe(true);
      expect(service.isPhoneValid('123-456-7890')).toBe(true);
    });

    it('should reject invalid phone formats', () => {
      expect(service.isPhoneValid('123')).toBe(false);
      expect(service.isPhoneValid('abcdefghij')).toBe(false);
    });
  });

  describe('canCreateStudent', () => {
    it('should return true when no existing student', () => {
      const result = service.canCreateStudent(null);
      expect(result).toBe(true);
    });

    it('should return false when student already exists', () => {
      const existingStudent: Student = {
        id: faker.string.uuid(),
        studentCode: 'STU24001',
        name: 'John',
        lastname: 'Doe',
        enrollmentDate: new Date(),
        status: 'active'
      };
      const result = service.canCreateStudent(existingStudent);
      expect(result).toBe(false);
    });
  });

  describe('canChangeStatus', () => {
    it('should allow valid status transitions', () => {
      expect(service.canChangeStatus('active', 'inactive')).toBe(true);
      expect(service.canChangeStatus('active', 'graduated')).toBe(true);
      expect(service.canChangeStatus('inactive', 'active')).toBe(true);
      expect(service.canChangeStatus('dropped', 'active')).toBe(true);
    });

    it('should reject invalid status transitions', () => {
      expect(service.canChangeStatus('graduated', 'active')).toBe(false);
      expect(service.canChangeStatus('active', 'invalid')).toBe(false);
    });
  });

  describe('createStudentEntity', () => {
    it('should create student entity with valid data', () => {
      const studentData = {
        name: 'John',
        lastname: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890'
      };

      const result = service.createStudentEntity(studentData, null);

      expect(result).toBeDefined();
      expect(result.id).toMatch(/^student-/);
      expect(result.studentCode).toMatch(/^STU\d{2}\d{3}$/);
      expect(result.name).toBe(studentData.name);
      expect(result.lastname).toBe(studentData.lastname);
      expect(result.status).toBe('active');
      expect(result.createdAt).toBeInstanceOf(Date);
    });

    it('should throw error when student already exists', () => {
      const studentData = {
        name: 'John',
        lastname: 'Doe'
      };
      const existingStudent: Student = {
        id: faker.string.uuid(),
        studentCode: 'STU24001',
        name: 'John',
        lastname: 'Doe',
        enrollmentDate: new Date(),
        status: 'active'
      };

      expect(() => service.createStudentEntity(studentData, existingStudent))
        .toThrow('Student already exists with this email or student code');
    });
  });

  describe('calculateAge', () => {
    it('should calculate age correctly', () => {
      const birthDate = new Date();
      birthDate.setFullYear(birthDate.getFullYear() - 25);

      const age = service.calculateAge(birthDate);
      expect(age).toBe(25);
    });

    it('should handle birthday not yet occurred this year', () => {
      const birthDate = new Date();
      birthDate.setFullYear(birthDate.getFullYear() - 25);
      birthDate.setMonth(birthDate.getMonth() + 1); // Next month

      const age = service.calculateAge(birthDate);
      expect(age).toBe(24);
    });
  });
});