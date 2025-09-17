import { TeacherDomainService } from '@domain/services/education/teacher-domain.service';
import { Teacher } from '@domain/entities/education/Teacher';
import { faker } from '@faker-js/faker';

describe('TeacherDomainService', () => {
  let service: TeacherDomainService;

  beforeEach(() => {
    service = new TeacherDomainService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateTeacherId', () => {
    it('should generate teacher ID with correct prefix', () => {
      const id = service.generateTeacherId();
      expect(id).toMatch(/^teacher-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it('should generate unique IDs', () => {
      const id1 = service.generateTeacherId();
      const id2 = service.generateTeacherId();
      expect(id1).not.toBe(id2);
    });
  });

  describe('generateTeacherCode', () => {
    it('should generate first teacher code correctly', () => {
      const year = new Date().getFullYear().toString().slice(-2);
      const code = service.generateTeacherCode();
      expect(code).toBe(`TCH${year}001`);
    });

    it('should increment teacher code correctly', () => {
      const year = new Date().getFullYear().toString().slice(-2);
      const lastCode = `TCH${year}005`;
      const code = service.generateTeacherCode(lastCode);
      expect(code).toBe(`TCH${year}006`);
    });
  });

  describe('validateTeacherCreation', () => {
    it('should validate correct teacher data', () => {
      const teacherData = {
        authId: faker.string.uuid(),
        specializations: ['TOEIC', 'IELTS'],
        hourlyRate: 50,
        experience: 5
      };
      expect(() => service.validateTeacherCreation(teacherData)).not.toThrow();
    });

    it('should throw error for missing authId', () => {
      const teacherData = { specializations: ['TOEIC'] };
      expect(() => service.validateTeacherCreation(teacherData)).toThrow('Auth ID is required for teacher');
    });

    it('should throw error for missing specializations', () => {
      const teacherData = { authId: faker.string.uuid() };
      expect(() => service.validateTeacherCreation(teacherData)).toThrow('At least one specialization is required');
    });

    it('should throw error for negative hourly rate', () => {
      const teacherData = {
        authId: faker.string.uuid(),
        specializations: ['TOEIC'],
        hourlyRate: -10
      };
      expect(() => service.validateTeacherCreation(teacherData)).toThrow('Hourly rate cannot be negative');
    });

    it('should throw error for negative experience', () => {
      const teacherData = {
        authId: faker.string.uuid(),
        specializations: ['TOEIC'],
        experience: -1
      };
      expect(() => service.validateTeacherCreation(teacherData)).toThrow('Experience cannot be negative');
    });
  });

  describe('canCreateTeacher', () => {
    it('should return true when no existing teacher', () => {
      const result = service.canCreateTeacher(null);
      expect(result).toBe(true);
    });

    it('should return false when teacher already exists', () => {
      const existingTeacher: Teacher = {
        id: faker.string.uuid(),
        authId: faker.string.uuid(),
        teacherCode: 'TCH24001',
        specializations: ['TOEIC'],
        qualifications: [],
        isActive: true,
        hireDate: new Date()
      };
      const result = service.canCreateTeacher(existingTeacher);
      expect(result).toBe(false);
    });
  });

  describe('canTeachCourseType', () => {
    const teacher: Teacher = {
      id: faker.string.uuid(),
      authId: faker.string.uuid(),
      teacherCode: 'TCH24001',
      specializations: ['TOEIC', 'General English'],
      qualifications: [],
      isActive: true,
      hireDate: new Date()
    };

    it('should return true for matching specialization', () => {
      expect(service.canTeachCourseType(teacher, 'TOEIC')).toBe(true);
      expect(service.canTeachCourseType(teacher, 'General English')).toBe(true);
    });

    it('should return false for non-matching specialization', () => {
      expect(service.canTeachCourseType(teacher, 'IELTS')).toBe(false);
    });

    it('should return false for inactive teacher', () => {
      const inactiveTeacher = { ...teacher, isActive: false };
      expect(service.canTeachCourseType(inactiveTeacher, 'TOEIC')).toBe(false);
    });
  });

  describe('validateSpecializations', () => {
    it('should validate correct specializations', () => {
      expect(service.validateSpecializations(['TOEIC', 'IELTS'])).toBe(true);
      expect(service.validateSpecializations(['General English', 'Speaking'])).toBe(true);
    });

    it('should reject invalid specializations', () => {
      expect(service.validateSpecializations(['Invalid Specialization'])).toBe(false);
      expect(service.validateSpecializations(['TOEIC', 'Invalid'])).toBe(false);
    });
  });

  describe('createTeacherEntity', () => {
    it('should create teacher entity with valid data', () => {
      const teacherData = {
        authId: faker.string.uuid(),
        specializations: ['TOEIC', 'IELTS'],
        qualifications: ['Bachelor in English'],
        experience: 5,
        hourlyRate: 50
      };

      const result = service.createTeacherEntity(teacherData, null);

      expect(result).toBeDefined();
      expect(result.id).toMatch(/^teacher-/);
      expect(result.teacherCode).toMatch(/^TCH\d{2}\d{3}$/);
      expect(result.authId).toBe(teacherData.authId);
      expect(result.specializations).toEqual(teacherData.specializations);
      expect(result.isActive).toBe(true);
      expect(result.createdAt).toBeInstanceOf(Date);
    });

    it('should throw error when teacher already exists', () => {
      const teacherData = {
        authId: faker.string.uuid(),
        specializations: ['TOEIC']
      };
      const existingTeacher: Teacher = {
        id: faker.string.uuid(),
        authId: teacherData.authId,
        teacherCode: 'TCH24001',
        specializations: ['TOEIC'],
        qualifications: [],
        isActive: true,
        hireDate: new Date()
      };

      expect(() => service.createTeacherEntity(teacherData, existingTeacher))
        .toThrow('Teacher already exists for this auth ID');
    });

    it('should throw error for invalid specializations', () => {
      const teacherData = {
        authId: faker.string.uuid(),
        specializations: ['Invalid Specialization']
      };

      expect(() => service.createTeacherEntity(teacherData, null))
        .toThrow('Invalid specializations provided');
    });
  });

  describe('calculateWorkloadCapacity', () => {
    it('should calculate workload capacity correctly', () => {
      const result = service.calculateWorkloadCapacity(3, 6);

      expect(result.currentLoad).toBe(3);
      expect(result.capacity).toBe(50);
      expect(result.canTakeMore).toBe(true);
      expect(result.availableSlots).toBe(3);
    });

    it('should handle full capacity', () => {
      const result = service.calculateWorkloadCapacity(6, 6);

      expect(result.currentLoad).toBe(6);
      expect(result.capacity).toBe(100);
      expect(result.canTakeMore).toBe(false);
      expect(result.availableSlots).toBe(0);
    });

    it('should handle over capacity', () => {
      const result = service.calculateWorkloadCapacity(8, 6);

      expect(result.currentLoad).toBe(8);
      expect(result.capacity).toBe(133);
      expect(result.canTakeMore).toBe(false);
      expect(result.availableSlots).toBe(0);
    });
  });

  describe('isAvailableForAssignment', () => {
    const teacher: Teacher = {
      id: faker.string.uuid(),
      authId: faker.string.uuid(),
      teacherCode: 'TCH24001',
      specializations: ['TOEIC'],
      qualifications: [],
      isActive: true,
      hireDate: new Date()
    };

    it('should return true for active teacher with available slots', () => {
      expect(service.isAvailableForAssignment(teacher, 3)).toBe(true);
    });

    it('should return false for inactive teacher', () => {
      const inactiveTeacher = { ...teacher, isActive: false };
      expect(service.isAvailableForAssignment(inactiveTeacher, 3)).toBe(false);
    });

    it('should return false for teacher at max capacity', () => {
      expect(service.isAvailableForAssignment(teacher, 6)).toBe(false);
    });
  });
});