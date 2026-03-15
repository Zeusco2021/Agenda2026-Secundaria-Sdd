import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Course } from './Course';
import { StudentParent } from './StudentParent';
import { Notification } from './Notification';

@Entity('students')
export class Student {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 255, name: 'full_name' })
  fullName: string;

  @Column('varchar', { length: 36, name: 'course_id' })
  courseId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => Course, course => course.students, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @OneToMany(() => StudentParent, studentParent => studentParent.student)
  studentParents: StudentParent[];

  @OneToMany(() => Notification, notification => notification.student)
  notifications: Notification[];
}
