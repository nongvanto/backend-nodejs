import { StudentController } from '@api/controllers/student.controller';
import { StudentService } from '@application/services/student.service';
import { ResponseService } from '@application/services/response.service';
import { CreateStudentDto } from '@api/dto/student/create-student.dto';
import { UpdateStudentDto } from '@api/dto/student/update-student.dto';
import { Student } from '@domain/entities/education/Student';
import { NotFoundException } from '@nestjs/common';

describe('StudentController', () => {
  let controller: StudentController;
  let mockStudentService: jest.Mocked<StudentService>;
  let mockResponseService: jest.Mocked<ResponseService>;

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

  beforeEach(() => {
    mockStudentService = {
      createStudent: jest.fn(),
      findStudentById: jest.fn(),
      findStudentByCode: jest.fn(),
      findStudentByEmail: jest.fn(),
      findAllStudents: jest.fn(),
      updateStudent: jest.fn(),
      deleteStudent: jest.fn(),
      bulkCreateStudents: jest.fn(),
      searchStudents: jest.fn(),
      getStudentsByClass: jest.fn(),
    } as unknown as jest.Mocked<StudentService>;

    mockResponseService = {
      created: jest.fn(),
      retrieved: jest.fn(),
      updated: jest.fn(),
      success: jest.fn(),
      error: jest.fn(),
      paginated: jest.fn(),
      withRequest: jest.fn(),
      deleted: jest.fn(),
      internalError: jest.fn(),
      validationError: jest.fn(),
      unauthorizedError: jest.fn(),
      forbiddenError: jest.fn(),
      notFoundError: jest.fn(),
    } as unknown as jest.Mocked<ResponseService>;

    controller = new StudentController(mockStudentService, mockResponseService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createStudent', () => {
    it('should create a new student', async () => {
      const createStudentDto: CreateStudentDto = {
        name: 'John',
        lastname: 'Doe',
        email: 'john.doe@email.com',
        phone: '+84901234567',
      };

      const expectedResponse = { data: mockStudent, message: 'Student created successfully' };

      mockStudentService.createStudent.mockResolvedValue(mockStudent);
      mockResponseService.created.mockReturnValue(expectedResponse);

      const result = await controller.createStudent(createStudentDto);

      expect(mockStudentService.createStudent).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'John',
          lastname: 'Doe',
          email: 'john.doe@email.com',
          phone: '+84901234567',
        })
      );
      expect(mockResponseService.created).toHaveBeenCalledWith(
        mockStudent,
        'Student created successfully'
      );
      expect(result).toEqual(expectedResponse);
    });

    it('should handle date string conversion', async () => {
      const createStudentDto: CreateStudentDto = {
        name: 'John',
        lastname: 'Doe',
        dateOfBirth: '1990-01-01',
        enrollmentDate: '2024-01-15',
      };

      mockStudentService.createStudent.mockResolvedValue(mockStudent);
      mockResponseService.created.mockReturnValue({ data: mockStudent, message: 'Student created successfully' });

      await controller.createStudent(createStudentDto);

      expect(mockStudentService.createStudent).toHaveBeenCalledWith(
        expect.objectContaining({
          dateOfBirth: new Date('1990-01-01'),
          enrollmentDate: new Date('2024-01-15'),
        })
      );
    });
  });

  describe('getStudentById', () => {
    it('should return student if found', async () => {
      const expectedResponse = { data: mockStudent, message: 'Student retrieved successfully' };

      mockStudentService.findStudentById.mockResolvedValue(mockStudent);
      mockResponseService.retrieved.mockReturnValue(expectedResponse);

      const result = await controller.getStudentById('student-123');

      expect(mockStudentService.findStudentById).toHaveBeenCalledWith('student-123');
      expect(mockResponseService.retrieved).toHaveBeenCalledWith(
        mockStudent,
        'Student retrieved successfully'
      );
      expect(result).toEqual(expectedResponse);
    });

    it('should throw NotFoundException if student not found', async () => {
      mockStudentService.findStudentById.mockResolvedValue(null);

      await expect(controller.getStudentById('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateStudent', () => {
    it('should update student successfully', async () => {
      const updateStudentDto: UpdateStudentDto = {
        name: 'Jane',
        status: 'inactive',
      };

      const updatedStudent = { ...mockStudent, name: 'Jane', status: 'inactive' as const };
      const expectedResponse = { data: updatedStudent, message: 'Student updated successfully' };

      mockStudentService.updateStudent.mockResolvedValue(updatedStudent);
      mockResponseService.updated.mockReturnValue(expectedResponse);

      const result = await controller.updateStudent('student-123', updateStudentDto);

      expect(mockStudentService.updateStudent).toHaveBeenCalledWith(
        'student-123',
        expect.objectContaining({
          name: 'Jane',
          status: 'inactive',
        })
      );
      expect(mockResponseService.updated).toHaveBeenCalledWith(
        updatedStudent,
        'Student updated successfully'
      );
      expect(result).toEqual(expectedResponse);
    });
  });

  describe('deleteStudent', () => {
    it('should delete student successfully', async () => {
      const expectedResponse = { message: 'Student deleted successfully' };

      mockStudentService.deleteStudent.mockResolvedValue(undefined);
      mockResponseService.success.mockReturnValue(expectedResponse);

      const result = await controller.deleteStudent('student-123');

      expect(mockStudentService.deleteStudent).toHaveBeenCalledWith('student-123');
      expect(mockResponseService.success).toHaveBeenCalledWith('Student deleted successfully');
      expect(result).toEqual(expectedResponse);
    });
  });
});