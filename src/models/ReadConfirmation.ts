import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Notification } from './Notification';
import { Parent } from './Parent';

@Entity('read_confirmations')
@Index('unique_confirmation', ['notificationId', 'parentId'], { unique: true })
@Index('idx_parent', ['parentId', 'confirmedAt'])
export class ReadConfirmation {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 36, name: 'notification_id' })
  notificationId: string;

  @Column('varchar', { length: 36, name: 'parent_id' })
  parentId: string;

  @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true, default: null })
  confirmedAt: Date | null;

  @ManyToOne(() => Notification, notification => notification.readConfirmations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'notification_id' })
  notification: Notification;

  @ManyToOne(() => Parent, parent => parent.readConfirmations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'parent_id' })
  parent: Parent;
}
