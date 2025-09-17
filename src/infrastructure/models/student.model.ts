import * as mongoose from 'mongoose';

export const StudentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  lastname: { type: String, required: true },
  email: { type: String, sparse: true },
  phone: { type: String, sparse: true },
  dateOfBirth: { type: Date },
  address: { type: String },
  emergencyContact: { type: String },
  emergencyPhone: { type: String },
  enrollmentDate: { type: Date, required: true },
  status: {
    type: String,
    required: true,
    enum: ['active', 'inactive', 'graduated', 'dropped'],
    default: 'active'
  },
  notes: { type: String },
}, {
  timestamps: true,
});

// Indexes for better query performance
StudentSchema.index({ studentCode: 1 });
StudentSchema.index({ email: 1 }, { sparse: true });
StudentSchema.index({ status: 1 });
StudentSchema.index({ name: 1, lastname: 1 });
StudentSchema.index({ enrollmentDate: -1 });

export interface StudentDocument extends mongoose.Document {
  readonly id: string;
  readonly studentCode: string;
  readonly name: string;
  readonly lastname: string;
  readonly email?: string;
  readonly phone?: string;
  readonly dateOfBirth?: Date;
  readonly address?: string;
  readonly emergencyContact?: string;
  readonly emergencyPhone?: string;
  readonly enrollmentDate: Date;
  readonly status: 'active' | 'inactive' | 'graduated' | 'dropped';
  readonly notes?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}