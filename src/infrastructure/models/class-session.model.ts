import * as mongoose from 'mongoose';

export const ClassSessionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  classId: { type: String, required: true },
  teacherId: { type: String, required: true },
  sessionDate: { type: Date, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  room: { type: String },
  topic: { type: String },
  materials: [{ type: String }],
  status: {
    type: String,
    required: true,
    enum: ['scheduled', 'active', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  notes: { type: String },
}, {
  timestamps: true,
});

// Indexes for better query performance
ClassSessionSchema.index({ classId: 1 });
ClassSessionSchema.index({ teacherId: 1 });
ClassSessionSchema.index({ sessionDate: 1 });
ClassSessionSchema.index({ status: 1 });
ClassSessionSchema.index({ teacherId: 1, sessionDate: 1 });
ClassSessionSchema.index({ teacherId: 1, sessionDate: 1, startTime: 1, endTime: 1 });

export interface ClassSessionDocument extends mongoose.Document {
  readonly id: string;
  readonly classId: string;
  readonly teacherId: string;
  readonly sessionDate: Date;
  readonly startTime: string;
  readonly endTime: string;
  readonly room?: string;
  readonly topic?: string;
  readonly materials?: string[];
  readonly status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  readonly notes?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}