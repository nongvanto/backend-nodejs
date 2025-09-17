import { Injectable } from '@nestjs/common';
import { ClassNote } from '@domain/entities/education/ClassNote';
import { IClassNoteRepository } from '@domain/interfaces/repositories/education/class-note-repository.interface';

@Injectable()
export class ClassNoteRepository implements IClassNoteRepository {
  private notes: ClassNote[] = [];

  async create(note: Partial<ClassNote>): Promise<ClassNote> {
    const newNote = {
      id: Date.now().toString(),
      classId: note.classId || '',
      teacherId: note.teacherId || '',
      title: note.title || '',
      content: note.content || '',
      noteDate: note.noteDate || new Date(),
      type: note.type || 'other',
      isPrivate: note.isPrivate || false,
      priority: note.priority || 'medium',
      tags: note.tags || [],
      createdAt: new Date(),
      updatedAt: new Date(),
    } as ClassNote;
    
    this.notes.push(newNote);
    return newNote;
  }

  async findById(id: string): Promise<ClassNote | null> {
    return this.notes.find(n => n.id === id) || null;
  }

  async findByClassId(classId: string): Promise<ClassNote[]> {
    return this.notes.filter(n => n.classId === classId);
  }

  async findByTeacherId(teacherId: string): Promise<ClassNote[]> {
    return this.notes.filter(n => n.teacherId === teacherId);
  }

  async findByClassAndTeacher(classId: string, teacherId: string): Promise<ClassNote[]> {
    return this.notes.filter(n => n.classId === classId && n.teacherId === teacherId);
  }

  async findAll(filters?: {
    classId?: string;
    teacherId?: string;
    type?: string;
    isPrivate?: boolean;
    priority?: string;
    tags?: string[];
    dateFrom?: Date;
    dateTo?: Date;
    page?: number;
    limit?: number;
  }): Promise<{ notes: ClassNote[]; total: number }> {
    let filtered = this.notes;
    
    if (filters) {
      if (filters.classId) filtered = filtered.filter(n => n.classId === filters.classId);
      if (filters.teacherId) filtered = filtered.filter(n => n.teacherId === filters.teacherId);
      if (filters.type) filtered = filtered.filter(n => n.type === filters.type);
      if (filters.isPrivate !== undefined) filtered = filtered.filter(n => n.isPrivate === filters.isPrivate);
      if (filters.priority) filtered = filtered.filter(n => n.priority === filters.priority);
      if (filters.tags) filtered = filtered.filter(n => filters.tags!.some(tag => n.tags?.includes(tag)));
      if (filters.dateFrom) filtered = filtered.filter(n => n.noteDate >= filters.dateFrom!);
      if (filters.dateTo) filtered = filtered.filter(n => n.noteDate <= filters.dateTo!);
    }

    return { notes: filtered, total: filtered.length };
  }

  async update(id: string, note: Partial<ClassNote>): Promise<ClassNote> {
    const index = this.notes.findIndex(n => n.id === id);
    if (index === -1) throw new Error('Note not found');
    
    this.notes[index] = { ...this.notes[index], ...note, updatedAt: new Date() };
    return this.notes[index];
  }

  async delete(id: string): Promise<void> {
    const index = this.notes.findIndex(n => n.id === id);
    if (index === -1) throw new Error('Note not found');
    this.notes.splice(index, 1);
  }

  async findRecentNotes(teacherId: string, limit = 10): Promise<ClassNote[]> {
    return this.notes
      .filter(n => n.teacherId === teacherId)
      .sort((a, b) => b.noteDate.getTime() - a.noteDate.getTime())
      .slice(0, limit);
  }
}