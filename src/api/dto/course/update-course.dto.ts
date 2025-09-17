import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsIn, IsArray, IsBoolean, Min, MaxLength } from 'class-validator';

export class UpdateCourseDto {
  @ApiProperty({ description: 'Course name', example: 'TOEIC Preparation Course', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiProperty({ description: 'Course description', example: 'Comprehensive TOEIC test preparation course', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    description: 'Course type',
    example: 'TOEIC',
    enum: ['TOEIC', 'IELTS', 'General English', 'Business English'],
    required: false
  })
  @IsOptional()
  @IsIn(['TOEIC', 'IELTS', 'General English', 'Business English'])
  courseType?: 'TOEIC' | 'IELTS' | 'General English' | 'Business English';

  @ApiProperty({
    description: 'Course level',
    example: 'Intermediate',
    enum: ['Beginner', 'Elementary', 'Intermediate', 'Upper-Intermediate', 'Advanced'],
    required: false
  })
  @IsOptional()
  @IsIn(['Beginner', 'Elementary', 'Intermediate', 'Upper-Intermediate', 'Advanced'])
  level?: 'Beginner' | 'Elementary' | 'Intermediate' | 'Upper-Intermediate' | 'Advanced';

  @ApiProperty({ description: 'Total course duration in hours', example: 120, required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  duration?: number;

  @ApiProperty({ description: 'Maximum number of students per class', example: 15, required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  maxStudents?: number;

  @ApiProperty({ description: 'Base price in VND', example: 2000000, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  basePrice?: number;

  @ApiProperty({
    description: 'Course materials list',
    example: ['TOEIC Official Guide', 'Practice Tests Book'],
    required: false
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  materials?: string[];

  @ApiProperty({
    description: 'Learning objectives',
    example: ['Achieve TOEIC score 750+', 'Master business vocabulary'],
    required: false
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  objectives?: string[];

  @ApiProperty({ description: 'Course code', example: 'TOEI2024001', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  courseCode?: string;

  @ApiProperty({ description: 'Whether course is active', example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}