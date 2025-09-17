import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsOptional, IsDateString, IsPhoneNumber, MinLength, MaxLength } from 'class-validator';

export class CreateStudentDto {
  @ApiProperty({ description: 'Student first name', example: 'John' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  name: string;

  @ApiProperty({ description: 'Student last name', example: 'Doe' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastname: string;

  @ApiProperty({ description: 'Student email address', example: 'john.doe@email.com', required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ description: 'Student phone number', example: '+84901234567', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: 'Student date of birth', example: '1990-01-01', required: false })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiProperty({ description: 'Student address', example: '123 Main St, Ho Chi Minh City', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @ApiProperty({ description: 'Emergency contact name', example: 'Jane Doe', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  emergencyContact?: string;

  @ApiProperty({ description: 'Emergency contact phone', example: '+84907654321', required: false })
  @IsOptional()
  @IsString()
  emergencyPhone?: string;

  @ApiProperty({ description: 'Enrollment date', example: '2024-01-15', required: false })
  @IsOptional()
  @IsDateString()
  enrollmentDate?: string;

  @ApiProperty({ description: 'Student notes', example: 'Transfer student from another school', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}