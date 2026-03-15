import { Entity, PrimaryColumn, Column, CreateDateColumn, OneToMany, Index } from 'typeorm';
import { SchoolDayEvent } from './SchoolDayEvent';

@Entity('school_days')
@Index('idx_date', ['date'])
export class SchoolDay {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('date', { unique: true })
  date: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => SchoolDayEvent, schoolDayEvent => schoolDayEvent.schoolDay)
  events: SchoolDayEvent[];
}
