import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, Min, Max, MaxLength } from 'class-validator';

export class CreateEnrollmentDto {
  @ApiProperty({ description: 'Student ID to enroll', example: 'student-123' })
  @IsString()
  studentId: string;

  @ApiProperty({ description: 'Class ID to enroll in', example: 'class-456' })
  @IsString()
  classId: string;

  @ApiProperty({
    description: 'Discount percentage (0-100)',
    example: 10,
    required: false,
    minimum: 0,
    maximum: 100
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercentage?: number;

  @ApiProperty({
    description: 'Reason for discount',
    example: 'Early bird discount',
    required: false
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  discountReason?: string;

  @ApiProperty({
    description: 'Additional notes for enrollment',
    example: 'Student transferred from another class',
    required: false
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}