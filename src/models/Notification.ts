import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';
import { Teacher } from './Teacher';
import { Subject } from './Subject';
import { Student } from './Student';
import { Course } from './Course';
import { ReadConfirmation } from './ReadConfirmation';

@Entity('notifications')
@Index('idx_teacher', ['teacherId', 'sentAt'])
@Index('idx_student', ['studentId', 'sentAt'])
export class Notification {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 36, name: 'teacher_id' })
  teacherId: string;

  @Column('varchar', { length: 36, name: 'subject_id' })
  subjectId: string;

  @Column('varchar', { length: 36, name: 'student_id' })
  studentId: string;

  @Column('varchar', { length: 36, name: 'course_id' })
  courseId: string;

  @Column('text')
  content: string;

  @CreateDateColumn({ name: 'sent_at' })
  sentAt: Date;

  @ManyToOne(() => Teacher, teacher => teacher.notifications, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'teacher_id' })
  teacher: Teacher;

  @ManyToOne(() => Subject, subject => subject.notifications, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subject_id' })
  subject: Subject;

  @ManyToOne(() => Student, student => student.notifications, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'student_id' })
  student: Student;

  @ManyToOne(() => Course, course => course.notifications, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @OneToMany(() => ReadConfirmation, readConfirmation => readConfirmation.notification)
  readConfirmations: ReadConfirmation[];
}
