import { Injectable } from '@nestjs/common';
import { ClassMaterial } from '@domain/entities/education/ClassMaterial';
import { IClassMaterialRepository } from '@domain/interfaces/repositories/education/class-material-repository.interface';

@Injectable()
export class ClassMaterialRepository implements IClassMaterialRepository {
  // Temporary stub implementation
  private materials: ClassMaterial[] = [];

  async create(material: Partial<ClassMaterial>): Promise<ClassMaterial> {
    const newMaterial = {
      id: Date.now().toString(),
      classId: material.classId || '',
      teacherId: material.teacherId || '',
      title: material.title || '',
      description: material.description || '',
      fileName: material.fileName || 'unknown.pdf',
      originalName: material.originalName || 'unknown.pdf',
      filePath: material.filePath || '',
      fileSize: material.fileSize || 0,
      mimeType: material.mimeType || 'application/pdf',
      uploadDate: new Date(),
      isActive: true,
      category: material.category || 'other',
      tags: material.tags || [],
      createdAt: new Date(),
      updatedAt: new Date(),
    } as ClassMaterial;
    
    this.materials.push(newMaterial);
    return newMaterial;
  }

  async findById(id: string): Promise<ClassMaterial | null> {
    return this.materials.find(m => m.id === id) || null;
  }

  async findByClassId(classId: string): Promise<ClassMaterial[]> {
    return this.materials.filter(m => m.classId === classId && m.isActive);
  }

  async findByTeacherId(teacherId: string): Promise<ClassMaterial[]> {
    return this.materials.filter(m => m.teacherId === teacherId && m.isActive);
  }

  async findByClassAndTeacher(classId: string, teacherId: string): Promise<ClassMaterial[]> {
    return this.materials.filter(m => m.classId === classId && m.teacherId === teacherId && m.isActive);
  }

  async findByFileName(fileName: string): Promise<ClassMaterial | null> {
    return this.materials.find(m => m.fileName === fileName) || null;
  }

  async findAll(filters?: {
    classId?: string;
    teacherId?: string;
    category?: string;
    isActive?: boolean;
    tags?: string[];
    page?: number;
    limit?: number;
  }): Promise<{ materials: ClassMaterial[]; total: number }> {
    let filtered = this.materials;
    
    if (filters) {
      if (filters.classId) filtered = filtered.filter(m => m.classId === filters.classId);
      if (filters.teacherId) filtered = filtered.filter(m => m.teacherId === filters.teacherId);
      if (filters.category) filtered = filtered.filter(m => m.category === filters.category);
      if (filters.isActive !== undefined) filtered = filtered.filter(m => m.isActive === filters.isActive);
      if (filters.tags) filtered = filtered.filter(m => filters.tags!.some(tag => m.tags?.includes(tag)));
    }

    return { materials: filtered, total: filtered.length };
  }

  async update(id: string, material: Partial<ClassMaterial>): Promise<ClassMaterial> {
    const index = this.materials.findIndex(m => m.id === id);
    if (index === -1) throw new Error('Material not found');
    
    this.materials[index] = { ...this.materials[index], ...material, updatedAt: new Date() };
    return this.materials[index];
  }

  async delete(id: string): Promise<void> {
    const index = this.materials.findIndex(m => m.id === id);
    if (index === -1) throw new Error('Material not found');
    this.materials.splice(index, 1);
  }
}