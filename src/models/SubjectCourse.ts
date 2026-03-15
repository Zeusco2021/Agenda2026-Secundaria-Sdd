import { Entity, PrimaryColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Subject } from './Subject';
import { Course } from './Course';

@Entity('subject_courses')
export class SubjectCourse {
  @PrimaryColumn('varchar', { length: 36, name: 'subject_id' })
  subjectId: string;

  @PrimaryColumn('varchar', { length: 36, name: 'course_id' })
  courseId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Subject, subject => subject.subjectCourses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subject_id' })
  subject: Subject;

  @ManyToOne(() => Course, course => course.subjectCourses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;
}
