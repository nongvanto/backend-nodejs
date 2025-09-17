import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsIn, IsNumberString, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class StudentQueryDto {
  @ApiProperty({
    description: 'Filter by student status',
    example: 'active',
    enum: ['active', 'inactive', 'graduated', 'dropped'],
    required: false
  })
  @IsOptional()
  @IsIn(['active', 'inactive', 'graduated', 'dropped'])
  status?: 'active' | 'inactive' | 'graduated' | 'dropped';

  @ApiProperty({
    description: 'Search students by name, email, or student code',
    example: 'john',
    required: false
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Page number for pagination',
    example: 1,
    default: 1,
    required: false
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsNumberString()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Number of items per page',
    example: 10,
    default: 10,
    required: false
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsNumberString()
  @Min(1)
  limit?: number = 10;
}