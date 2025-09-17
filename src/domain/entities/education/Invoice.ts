export class Invoice {
  readonly id: string;
  invoiceNumber: string;
  enrollmentId: string;
  studentId: string;
  classId: string;
  courseId: string;
  totalAmount: number;
  discountPercentage: number;
  discountAmount: number;
  finalAmount: number;
  issueDate: Date;
  dueDate: Date;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  items: InvoiceItem[];
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}