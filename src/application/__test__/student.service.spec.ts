import { Test, TestingModule } from '@nestjs/testing';
import { StudentService } from '@application/services/student.service';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { StudentDomainService } from '@domain/services/education/student-domain.service';
import { Student } from '@domain/entities/education/Student';

describe('StudentService', () => {
  let service: StudentService;
  let mockStudentRepository: jest.Mocked<IStudentRepository>;
  let studentDomainService: StudentDomainService;

  const mockStudent: Student = {
    id: 'student-123',
    studentCode: 'STU24001',
    name: 'John',
    lastname: 'Doe',
    email: 'john.doe@email.com',
    phone: '+84901234567',
    enrollmentDate: new Date('2024-01-15'),
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByStudentCode: jest.fn(),
      findByEmail: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByClassId: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StudentService,
        StudentDomainService,
        {
          provide: 'IStudentRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<StudentService>(StudentService);
    mockStudentRepository = module.get('IStudentRepository');
    studentDomainService = module.get<StudentDomainService>(StudentDomainService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createStudent', () => {
    it('should create a new student successfully', async () => {
      const studentData = {
        name: 'John',
        lastname: 'Doe',
        email: 'john.doe@email.com',
      };

      mockStudentRepository.findByEmail.mockResolvedValue(null);
      mockStudentRepository.findAll.mockResolvedValue({ students: [], total: 0 });
      mockStudentRepository.create.mockResolvedValue(mockStudent);

      const result = await service.createStudent(studentData);

      expect(mockStudentRepository.findByEmail).toHaveBeenCalledWith('john.doe@email.com');
      expect(mockStudentRepository.create).toHaveBeenCalled();
      expect(result).toEqual(mockStudent);
    });

    it('should throw error if email already exists', async () => {
      const studentData = {
        name: 'John',
        lastname: 'Doe',
        email: 'john.doe@email.com',
      };

      mockStudentRepository.findByEmail.mockResolvedValue(mockStudent);

      await expect(service.createStudent(studentData)).rejects.toThrow();
    });
  });

  describe('findStudentById', () => {
    it('should return student if found', async () => {
      mockStudentRepository.findById.mockResolvedValue(mockStudent);

      const result = await service.findStudentById('student-123');

      expect(mockStudentRepository.findById).toHaveBeenCalledWith('student-123');
      expect(result).toEqual(mockStudent);
    });

    it('should return null if student not found', async () => {
      mockStudentRepository.findById.mockResolvedValue(null);

      const result = await service.findStudentById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findAllStudents', () => {
    it('should return paginated students', async () => {
      const mockResult = { students: [mockStudent], total: 1 };
      mockStudentRepository.findAll.mockResolvedValue(mockResult);

      const result = await service.findAllStudents({ page: 1, limit: 10 });

      expect(mockStudentRepository.findAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
      expect(result).toEqual(mockResult);
    });

    it('should return filtered students', async () => {
      const filters = { status: 'active', search: 'John' };
      const mockResult = { students: [mockStudent], total: 1 };
      mockStudentRepository.findAll.mockResolvedValue(mockResult);

      const result = await service.findAllStudents(filters);

      expect(mockStudentRepository.findAll).toHaveBeenCalledWith(filters);
      expect(result).toEqual(mockResult);
    });
  });

  describe('updateStudent', () => {
    it('should update student successfully', async () => {
      const updateData = { name: 'Jane' };
      const updatedStudent = { ...mockStudent, name: 'Jane' };

      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockStudentRepository.update.mockResolvedValue(updatedStudent);

      const result = await service.updateStudent('student-123', updateData);

      expect(mockStudentRepository.findById).toHaveBeenCalledWith('student-123');
      expect(mockStudentRepository.update).toHaveBeenCalledWith('student-123', expect.objectContaining(updateData));
      expect(result).toEqual(updatedStudent);
    });

    it('should throw error if student not found', async () => {
      mockStudentRepository.findById.mockResolvedValue(null);

      await expect(service.updateStudent('nonexistent', { name: 'Jane' })).rejects.toThrow('Student not found');
    });

    it('should validate status change', async () => {
      const updateData = { status: 'graduated' as const };

      mockStudentRepository.findById.mockResolvedValue(mockStudent);

      // Mock domain service to reject this status change
      jest.spyOn(studentDomainService, 'canChangeStatus').mockReturnValue(false);

      await expect(service.updateStudent('student-123', updateData)).rejects.toThrow();
    });
  });

  describe('deleteStudent', () => {
    it('should delete student successfully', async () => {
      mockStudentRepository.findById.mockResolvedValue(mockStudent);
      mockStudentRepository.delete.mockResolvedValue(undefined);

      await service.deleteStudent('student-123');

      expect(mockStudentRepository.findById).toHaveBeenCalledWith('student-123');
      expect(mockStudentRepository.delete).toHaveBeenCalledWith('student-123');
    });

    it('should throw error if student not found', async () => {
      mockStudentRepository.findById.mockResolvedValue(null);

      await expect(service.deleteStudent('nonexistent')).rejects.toThrow('Student not found');
    });
  });

  describe('bulkCreateStudents', () => {
    it('should create multiple students successfully', async () => {
      const studentsData = [
        { name: 'John', lastname: 'Doe', email: 'john@email.com' },
        { name: 'Jane', lastname: 'Smith', email: 'jane@email.com' },
      ];

      mockStudentRepository.findByEmail.mockResolvedValue(null);
      mockStudentRepository.findAll.mockResolvedValue({ students: [], total: 0 });
      mockStudentRepository.create.mockResolvedValue(mockStudent);

      const result = await service.bulkCreateStudents(studentsData);

      expect(result).toHaveLength(2);
      expect(mockStudentRepository.create).toHaveBeenCalledTimes(2);
    });

    it('should handle errors during bulk creation', async () => {
      const studentsData = [
        { name: 'John', lastname: 'Doe', email: 'john@email.com' },
        { name: 'Jane', lastname: 'Smith', email: 'john@email.com' }, // Duplicate email
      ];

      mockStudentRepository.findByEmail
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(mockStudent); // Second call returns existing student

      await expect(service.bulkCreateStudents(studentsData)).rejects.toThrow();
    });
  });
});