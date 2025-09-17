import { ApiProperty } from '@nestjs/swagger';
import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateStudentDto } from './create-student.dto';

export class BulkImportStudentDto {
  @ApiProperty({
    description: 'Array of student data for bulk import',
    type: [CreateStudentDto],
    example: [
      {
        name: 'John',
        lastname: 'Doe',
        email: 'john.doe@email.com',
        phone: '+84901234567'
      },
      {
        name: 'Jane',
        lastname: 'Smith',
        email: 'jane.smith@email.com',
        phone: '+84907654321'
      }
    ]
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateStudentDto)
  students: CreateStudentDto[];
}