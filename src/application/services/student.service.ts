import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { Student } from '@domain/entities/education/Student';
import { IStudentRepository } from '@domain/interfaces/repositories/education/student-repository.interface';
import { StudentDomainService } from '@domain/services/education/student-domain.service';

@Injectable()
export class StudentService {
  constructor(
    @Inject('IStudentRepository') private readonly studentRepository: IStudentRepository,
    private readonly studentDomainService: StudentDomainService,
  ) {}

  async createStudent(studentData: Partial<Student>): Promise<Student> {
    const existingStudent = studentData.email
      ? await this.studentRepository.findByEmail(studentData.email)
      : null;

    const lastStudentCode = await this.getLastStudentCode();

    const student = this.studentDomainService.createStudentEntity(
      studentData,
      existingStudent,
      lastStudentCode,
    );

    return await this.studentRepository.create(student);
  }

  async findStudentById(id: string): Promise<Student | null> {
    return await this.studentRepository.findById(id);
  }

  async findStudentByCode(studentCode: string): Promise<Student | null> {
    return await this.studentRepository.findByStudentCode(studentCode);
  }

  async findStudentByEmail(email: string): Promise<Student | null> {
    return await this.studentRepository.findByEmail(email);
  }

  async findAllStudents(filters?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ students: Student[]; total: number }> {
    return await this.studentRepository.findAll(filters);
  }

  async updateStudent(id: string, updateData: Partial<Student>): Promise<Student> {
    const existingStudent = await this.studentRepository.findById(id);
    if (!existingStudent) {
      throw new NotFoundException('Student not found');
    }

    if (updateData.status && updateData.status !== existingStudent.status) {
      if (!this.studentDomainService.canChangeStatus(existingStudent.status, updateData.status)) {
        throw new BadRequestException(`Cannot change status from ${existingStudent.status} to ${updateData.status}`);
      }
    }

    if (updateData.email && updateData.email !== existingStudent.email) {
      const emailExists = await this.studentRepository.findByEmail(updateData.email);
      if (emailExists && emailExists.id !== id) {
        throw new BadRequestException('Email already exists');
      }
    }

    const updatedData = {
      ...updateData,
      updatedAt: new Date(),
    };

    return await this.studentRepository.update(id, updatedData);
  }

  async deleteStudent(id: string): Promise<void> {
    const existingStudent = await this.studentRepository.findById(id);
    if (!existingStudent) {
      throw new NotFoundException('Student not found');
    }

    await this.studentRepository.delete(id);
  }

  async bulkCreateStudents(studentsData: Partial<Student>[]): Promise<Student[]> {
    const createdStudents: Student[] = [];
    const errors: string[] = [];

    for (let i = 0; i < studentsData.length; i++) {
      try {
        const student = await this.createStudent(studentsData[i]);
        createdStudents.push(student);
      } catch (error) {
        errors.push(`Row ${i + 1}: ${error.message}`);
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException(`Bulk import failed for some records: ${errors.join(', ')}`);
    }

    return createdStudents;
  }

  async searchStudents(query: string, filters?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ students: Student[]; total: number }> {
    return await this.studentRepository.findAll({
      search: query,
      ...filters,
    });
  }

  async getStudentsByClass(classId: string): Promise<Student[]> {
    return await this.studentRepository.findByClassId(classId);
  }

  private async getLastStudentCode(): Promise<string | undefined> {
    const result = await this.studentRepository.findAll({
      page: 1,
      limit: 1,
    });

    if (result.students.length === 0) {
      return undefined;
    }

    return result.students[0].studentCode;
  }
}