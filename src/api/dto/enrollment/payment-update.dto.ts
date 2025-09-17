import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsIn, Min } from 'class-validator';

export class PaymentUpdateDto {
  @ApiProperty({
    description: 'Payment amount',
    example: 500000,
    minimum: 0
  })
  @IsNumber()
  @Min(0)
  amountPaid: number;

  @ApiProperty({
    description: 'Payment status after this payment',
    example: 'partial',
    enum: ['pending', 'partial', 'completed', 'overdue'],
    required: false
  })
  @IsOptional()
  @IsIn(['pending', 'partial', 'completed', 'overdue'])
  paymentStatus?: 'pending' | 'partial' | 'completed' | 'overdue';
}