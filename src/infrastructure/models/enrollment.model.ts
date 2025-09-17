import * as mongoose from 'mongoose';

export const EnrollmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  classId: { type: String, required: true },
  enrollmentDate: { type: Date, required: true },
  status: {
    type: String,
    required: true,
    enum: ['enrolled', 'completed', 'dropped', 'transferred'],
    default: 'enrolled'
  },
  finalGrade: { type: Number, min: 0, max: 100 },
  completionDate: { type: Date },
  discountPercentage: { type: Number, required: true, default: 0, min: 0, max: 100 },
  discountReason: { type: String },
  totalPaid: { type: Number, required: true, default: 0, min: 0 },
  paymentStatus: {
    type: String,
    required: true,
    enum: ['pending', 'partial', 'completed', 'overdue'],
    default: 'pending'
  },
  notes: { type: String },
}, {
  timestamps: true,
});

// Indexes for better query performance
EnrollmentSchema.index({ studentId: 1 });
EnrollmentSchema.index({ classId: 1 });
EnrollmentSchema.index({ studentId: 1, classId: 1 }, { unique: true });
EnrollmentSchema.index({ status: 1 });
EnrollmentSchema.index({ paymentStatus: 1 });
EnrollmentSchema.index({ enrollmentDate: -1 });

export interface EnrollmentDocument extends mongoose.Document {
  readonly id: string;
  readonly studentId: string;
  readonly classId: string;
  readonly enrollmentDate: Date;
  readonly status: 'enrolled' | 'completed' | 'dropped' | 'transferred';
  readonly finalGrade?: number;
  readonly completionDate?: Date;
  readonly discountPercentage: number;
  readonly discountReason?: string;
  readonly totalPaid: number;
  readonly paymentStatus: 'pending' | 'partial' | 'completed' | 'overdue';
  readonly notes?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}