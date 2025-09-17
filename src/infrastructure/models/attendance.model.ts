import { Document, Schema } from 'mongoose';

export interface AttendanceDocument extends Document {
  readonly id: string;
  studentId: string;
  classId: string;
  sessionDate: Date;
  status: 'present' | 'absent' | 'late' | 'excused';
  arrivalTime?: Date;
  notes?: string;
  recordedBy: string; // teacherId
  recordedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export const AttendanceSchema = new Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true, index: true },
  classId: { type: String, required: true, index: true },
  sessionDate: { type: Date, required: true, index: true },
  status: { 
    type: String, 
    required: true, 
    enum: ['present', 'absent', 'late', 'excused'] 
  },
  arrivalTime: { type: Date },
  notes: { type: String },
  recordedBy: { type: String, required: true, index: true },
  recordedAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: false, // We handle timestamps manually
  versionKey: false,
});

// Compound indexes for common queries
AttendanceSchema.index({ studentId: 1, classId: 1 });
AttendanceSchema.index({ classId: 1, sessionDate: 1 });
AttendanceSchema.index({ studentId: 1, sessionDate: 1 });