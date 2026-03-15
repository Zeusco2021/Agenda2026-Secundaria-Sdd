import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, Index } from 'typeorm';
import { Student } from './Student';
import { SubjectCourse } from './SubjectCourse';
import { Notification } from './Notification';

@Entity('courses')
@Index('unique_course', ['grade', 'section'], { unique: true })
export class Course {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 255 })
  name: string;

  @Column('varchar', { length: 50 })
  grade: string;

  @Column('varchar', { length: 50 })
  section: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Student, student => student.course)
  students: Student[];

  @OneToMany(() => SubjectCourse, subjectCourse => subjectCourse.course)
  subjectCourses: SubjectCourse[];

  @OneToMany(() => Notification, notification => notification.course)
  notifications: Notification[];
}
