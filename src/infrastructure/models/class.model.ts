import * as mongoose from 'mongoose';

const ScheduleSchema = new mongoose.Schema({
  dayOfWeek: [{ type: Number, min: 0, max: 6 }],
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
}, { _id: false });

export const ClassSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  classCode: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  teacherId: { type: String, required: true },
  name: { type: String, required: true },
  schedule: { type: ScheduleSchema, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  maxStudents: { type: Number, required: true, min: 1 },
  currentStudents: { type: Number, required: true, default: 0, min: 0 },
  room: { type: String },
  status: {
    type: String,
    required: true,
    enum: ['planned', 'active', 'completed', 'cancelled'],
    default: 'planned'
  },
  notes: { type: String },
}, {
  timestamps: true,
});

// Indexes for better query performance
ClassSchema.index({ classCode: 1 });
ClassSchema.index({ courseId: 1 });
ClassSchema.index({ teacherId: 1 });
ClassSchema.index({ status: 1 });
ClassSchema.index({ startDate: 1, endDate: 1 });
ClassSchema.index({ 'schedule.dayOfWeek': 1 });

export interface ClassDocument extends mongoose.Document {
  readonly id: string;
  readonly classCode: string;
  readonly courseId: string;
  readonly teacherId: string;
  readonly name: string;
  readonly schedule: {
    dayOfWeek: number[];
    startTime: string;
    endTime: string;
  };
  readonly startDate: Date;
  readonly endDate: Date;
  readonly maxStudents: number;
  readonly currentStudents: number;
  readonly room?: string;
  readonly status: 'planned' | 'active' | 'completed' | 'cancelled';
  readonly notes?: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}