import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsIn, Min, Max, MaxLength } from 'class-validator';

export class UpdateEnrollmentDto {
  @ApiProperty({
    description: 'Enrollment status',
    example: 'enrolled',
    enum: ['enrolled', 'completed', 'dropped', 'transferred'],
    required: false
  })
  @IsOptional()
  @IsIn(['enrolled', 'completed', 'dropped', 'transferred'])
  status?: 'enrolled' | 'completed' | 'dropped' | 'transferred';

  @ApiProperty({
    description: 'Final grade (0-100)',
    example: 85,
    required: false,
    minimum: 0,
    maximum: 100
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  finalGrade?: number;

  @ApiProperty({
    description: 'Discount percentage (0-100)',
    example: 15,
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
    example: 'Loyalty discount',
    required: false
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  discountReason?: string;

  @ApiProperty({
    description: 'Total amount paid',
    example: 1500000,
    required: false,
    minimum: 0
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  totalPaid?: number;

  @ApiProperty({
    description: 'Payment status',
    example: 'partial',
    enum: ['pending', 'partial', 'completed', 'overdue'],
    required: false
  })
  @IsOptional()
  @IsIn(['pending', 'partial', 'completed', 'overdue'])
  paymentStatus?: 'pending' | 'partial' | 'completed' | 'overdue';

  @ApiProperty({
    description: 'Additional notes',
    example: 'Payment plan approved',
    required: false
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}