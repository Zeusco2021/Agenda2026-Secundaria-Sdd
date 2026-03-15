import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { StudentParent } from './StudentParent';
import { ReadConfirmation } from './ReadConfirmation';

@Entity('parents')
export class Parent {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 255, name: 'full_name' })
  fullName: string;

  @Column('varchar', { length: 255, unique: true })
  email: string;

  @Column('varchar', { length: 100, unique: true })
  username: string;

  @Column('varchar', { length: 255, name: 'password_hash' })
  passwordHash: string;

  @Column('varchar', { length: 20, nullable: true })
  phone: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => StudentParent, studentParent => studentParent.parent)
  studentParents: StudentParent[];

  @OneToMany(() => ReadConfirmation, readConfirmation => readConfirmation.parent)
  readConfirmations: ReadConfirmation[];
}
