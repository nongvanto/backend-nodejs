import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsDateString,
  IsArray,
  IsNumber,
  IsOptional,
  ValidateNested,
  Min,
  Max,
  MaxLength
} from 'class-validator';
import { Type } from 'class-transformer';

class ScheduleDto {
  @ApiProperty({
    description: 'Days of week (0=Sunday, 1=Monday, ..., 6=Saturday)',
    example: [1, 3, 5],
    type: [Number]
  })
  @IsArray()
  @IsNumber({}, { each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  dayOfWeek: number[];

  @ApiProperty({ description: 'Start time in HH:mm format', example: '09:00' })
  @IsString()
  startTime: string;

  @ApiProperty({ description: 'End time in HH:mm format', example: '11:00' })
  @IsString()
  endTime: string;
}

export class CreateClassDto {
  @ApiProperty({ description: 'Course ID', example: 'course-123' })
  @IsString()
  courseId: string;

  @ApiProperty({ description: 'Primary teacher ID', example: 'teacher-456' })
  @IsString()
  teacherId: string;

  @ApiProperty({ description: 'Class name', example: 'TOEIC Morning Class A' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({ description: 'Class schedule', type: ScheduleDto })
  @ValidateNested()
  @Type(() => ScheduleDto)
  schedule: ScheduleDto;

  @ApiProperty({ description: 'Class start date', example: '2024-02-01' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'Class end date', example: '2024-05-01' })
  @IsDateString()
  endDate: string;

  @ApiProperty({ description: 'Maximum number of students', example: 15 })
  @IsNumber()
  @Min(1)
  maxStudents: number;

  @ApiProperty({ description: 'Room assignment', example: 'Room 101', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  room?: string;

  @ApiProperty({ description: 'Additional notes', example: 'Intensive course with extra homework', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}