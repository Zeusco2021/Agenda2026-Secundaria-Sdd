import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Subject } from './Subject';
import { Notification } from './Notification';

@Entity('teachers')
export class Teacher {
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

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Subject, subject => subject.teacher)
  subjects: Subject[];

  @OneToMany(() => Notification, notification => notification.teacher)
  notifications: Notification[];
}
