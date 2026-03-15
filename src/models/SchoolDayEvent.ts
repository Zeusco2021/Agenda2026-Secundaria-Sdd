import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { SchoolDay } from './SchoolDay';

@Entity('school_day_events')
export class SchoolDayEvent {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 36, name: 'school_day_id' })
  schoolDayId: string;

  @Column('varchar', { length: 255 })
  title: string;

  @Column('text', { nullable: true })
  description: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => SchoolDay, schoolDay => schoolDay.events, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'school_day_id' })
  schoolDay: SchoolDay;
}
