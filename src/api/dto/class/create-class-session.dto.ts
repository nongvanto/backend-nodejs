import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, IsOptional, IsArray, MaxLength } from 'class-validator';

export class CreateClassSessionDto {
  @ApiProperty({ description: 'Class ID', example: 'class-123' })
  @IsString()
  classId: string;

  @ApiProperty({ description: 'Teacher ID for this session', example: 'teacher-456' })
  @IsString()
  teacherId: string;

  @ApiProperty({ description: 'Session date', example: '2024-02-01' })
  @IsDateString()
  sessionDate: string;

  @ApiProperty({ description: 'Start time in HH:mm format', example: '09:00' })
  @IsString()
  startTime: string;

  @ApiProperty({ description: 'End time in HH:mm format', example: '11:00' })
  @IsString()
  endTime: string;

  @ApiProperty({ description: 'Room for this session', example: 'Room 101', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  room?: string;

  @ApiProperty({ description: 'Session topic', example: 'Listening Practice', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  topic?: string;

  @ApiProperty({
    description: 'Materials for this session',
    example: ['Workbook Chapter 3', 'Audio files'],
    required: false
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  materials?: string[];

  @ApiProperty({ description: 'Session notes', example: 'Focus on pronunciation', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}