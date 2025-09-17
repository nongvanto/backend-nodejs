import { Document, Schema } from 'mongoose';

export interface HomeworkDocument extends Document {
  readonly id: string;
  classId: string;
  teacherId: string;
  title: string;
  description: string;
  assignedDate: Date;
  dueDate: Date;
  type: 'exercise' | 'essay' | 'presentation' | 'test' | 'project';
  attachments?: string[];
  instructions?: string;
  maxGrade: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export const HomeworkSchema = new Schema({
  id: { type: String, required: true, unique: true },
  classId: { type: String, required: true, index: true },
  teacherId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  assignedDate: { type: Date, required: true },
  dueDate: { type: Date, required: true, index: true },
  type: { 
    type: String, 
    required: true, 
    enum: ['exercise', 'essay', 'presentation', 'test', 'project'] 
  },
  attachments: { type: [String], default: [] },
  instructions: { type: String },
  maxGrade: { type: Number, required: true },
  isActive: { type: Boolean, default: true, index: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: false,
  versionKey: false,
});

// Compound indexes for common queries
HomeworkSchema.index({ classId: 1, isActive: 1 });
HomeworkSchema.index({ teacherId: 1, dueDate: 1 });