import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Teacher } from './Teacher';
import { SubjectCourse } from './SubjectCourse';
import { Notification } from './Notification';

@Entity('subjects')
export class Subject {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 255 })
  name: string;

  @Column('varchar', { length: 36, name: 'teacher_id' })
  teacherId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => Teacher, teacher => teacher.subjects, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'teacher_id' })
  teacher: Teacher;

  @OneToMany(() => SubjectCourse, subjectCourse => subjectCourse.subject)
  subjectCourses: SubjectCourse[];

  @OneToMany(() => Notification, notification => notification.subject)
  notifications: Notification[];
}
