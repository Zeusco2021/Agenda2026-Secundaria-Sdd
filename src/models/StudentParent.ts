import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Student } from './Student';
import { Parent } from './Parent';

export enum RelationshipType {
  FATHER = 'FATHER',
  MOTHER = 'MOTHER',
  LEGAL_GUARDIAN = 'LEGAL_GUARDIAN',
  OTHER = 'OTHER'
}

@Entity('student_parents')
export class StudentParent {
  @PrimaryColumn('varchar', { length: 36, name: 'student_id' })
  studentId: string;

  @PrimaryColumn('varchar', { length: 36, name: 'parent_id' })
  parentId: string;

  @Column({
    type: 'enum',
    enum: RelationshipType,
    name: 'relationship_type'
  })
  relationshipType: RelationshipType;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Student, student => student.studentParents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student: Student;

  @ManyToOne(() => Parent, parent => parent.studentParents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'parent_id' })
  parent: Parent;
}
