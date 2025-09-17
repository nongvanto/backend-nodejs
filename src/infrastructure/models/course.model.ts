import * as mongoose from 'mongoose';

export const CourseSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  courseCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String },
  courseType: {
    type: String,
    required: true,
    enum: ['TOEIC', 'IELTS', 'General English', 'Business English']
  },
  level: {
    type: String,
    required: true,
    enum: ['Beginner', 'Elementary', 'Intermediate', 'Upper-Intermediate', 'Advanced']
  },
  duration: { type: Number, required: true, min: 1 },
  maxStudents: { type: Number, required: true, min: 1 },
  basePrice: { type: Number, required: true, min: 0 },
  materials: [{ type: String }],
  objectives: [{ type: String }],
  isActive: { type: Boolean, required: true, default: true },
}, {
  timestamps: true,
});

// Indexes for better query performance
CourseSchema.index({ courseCode: 1 });
CourseSchema.index({ courseType: 1 });
CourseSchema.index({ level: 1 });
CourseSchema.index({ isActive: 1 });
CourseSchema.index({ name: 'text', description: 'text' });

export interface CourseDocument extends mongoose.Document {
  readonly id: string;
  readonly courseCode: string;
  readonly name: string;
  readonly description?: string;
  readonly courseType: 'TOEIC' | 'IELTS' | 'General English' | 'Business English';
  readonly level: 'Beginner' | 'Elementary' | 'Intermediate' | 'Upper-Intermediate' | 'Advanced';
  readonly duration: number;
  readonly maxStudents: number;
  readonly basePrice: number;
  readonly materials?: string[];
  readonly objectives?: string[];
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}