export class Payment {
  readonly id: string;
  paymentNumber: string;
  enrollmentId: string;
  invoiceId?: string;
  studentId: string;
  amount: number;
  paymentMethod: 'cash' | 'bank_transfer' | 'credit_card' | 'online';
  paymentDate: Date;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  transactionId?: string;
  notes?: string;
  processedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}