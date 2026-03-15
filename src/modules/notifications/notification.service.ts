import { AppDataSource } from '../../config/database';
import { Notification } from '../../models/Notification';
import { ReadConfirmation } from '../../models/ReadConfirmation';
import { Teacher } from '../../models/Teacher';
import { Subject } from '../../models/Subject';
import { Student } from '../../models/Student';
import { Course } from '../../models/Course';
import { Parent } from '../../models/Parent';
import { SubjectCourse } from '../../models/SubjectCourse';
import { randomUUID } from 'crypto';

export interface NotificationCreate {
  teacherId: string;
  subjectId: string;
  studentId: string;
  courseId: string;
  content: string;
  parentIds: string[];
}

export interface NotificationInfo {
  id: string;
  teacherId: string;
  teacherName: string;
  subjectId: string;
  subjectName: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  content: string;
  sentAt: Date;
  isRead: boolean;
  confirmedAt?: Date | null;
}

export interface ReadConfirmationInfo {
  notificationId: string;
  parentId: string;
  confirmedAt: Date | null;
}

export interface ConfirmationStatus {
  notificationId: string;
  totalRecipients: number;
  confirmedCount: number;
  confirmations: ReadConfirmationInfo[];
}

export interface NotificationFilters {
  studentId?: string;
  subjectId?: string;
  startDate?: Date;
  endDate?: Date;
  onlyUnread?: boolean;
}

export class NotificationService {
  private notificationRepository = AppDataSource.getRepository(Notification);
  private readConfirmationRepository = AppDataSource.getRepository(ReadConfirmation);
  private parentRepository = AppDataSource.getRepository(Parent);

  /**
   * Create and send a notification to multiple parents
   * Uses database transaction to ensure atomicity
   * Validates that teacher has permission to send notification about the student
   */
  async createNotification(data: NotificationCreate): Promise<NotificationInfo> {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Validate that teacher exists
      const teacher = await queryRunner.manager.findOne(Teacher, {
        where: { id: data.teacherId }
      });
      if (!teacher) {
        throw new Error('Teacher not found');
      }

      // Validate that subject exists and belongs to teacher
      const subject = await queryRunner.manager.findOne(Subject, {
        where: { id: data.subjectId, teacherId: data.teacherId }
      });
      if (!subject) {
        throw new Error('Subject not found or does not belong to teacher');
      }

      // Validate that student exists
      const student = await queryRunner.manager.findOne(Student, {
        where: { id: data.studentId },
        relations: ['course']
      });
      if (!student) {
        throw new Error('Student not found');
      }

      // Validate that course exists and matches student's course
      const course = await queryRunner.manager.findOne(Course, {
        where: { id: data.courseId }
      });
      if (!course) {
        throw new Error('Course not found');
      }
      if (student.courseId !== data.courseId) {
        throw new Error('Course does not match student course');
      }

      // Validate that teacher has permission to send notification about this student
      // Teacher must teach the subject in the student's course
      const subjectCourse = await queryRunner.manager.findOne(SubjectCourse, {
        where: { subjectId: data.subjectId, courseId: data.courseId }
      });
      if (!subjectCourse) {
        throw new Error('Teacher does not teach this subject in this course');
      }

      // Validate that all parents exist
      const parents = await queryRunner.manager.findByIds(Parent, data.parentIds);
      if (parents.length !== data.parentIds.length) {
        throw new Error('One or more parents not found');
      }

      // Create notification
      const notificationId = randomUUID();
      const notification = queryRunner.manager.create(Notification, {
        id: notificationId,
        teacherId: data.teacherId,
        subjectId: data.subjectId,
        studentId: data.studentId,
        courseId: data.courseId,
        content: data.content
      });
      await queryRunner.manager.save(notification);

      // Create read confirmation records for all parents (initially unconfirmed)
      // confirmedAt will be null until the parent confirms reading
      for (const parentId of data.parentIds) {
        const readConfirmation = queryRunner.manager.create(ReadConfirmation, {
          id: randomUUID(),
          notificationId: notificationId,
          parentId: parentId,
          confirmedAt: null
        });
        await queryRunner.manager.save(readConfirmation);
      }

      await queryRunner.commitTransaction();

      // Return notification info
      return {
        id: notificationId,
        teacherId: data.teacherId,
        teacherName: teacher.fullName,
        subjectId: data.subjectId,
        subjectName: subject.name,
        studentId: data.studentId,
        studentName: student.fullName,
        courseId: data.courseId,
        courseName: course.name,
        content: data.content,
        sentAt: notification.sentAt,
        isRead: false,
        confirmedAt: undefined
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Get notifications for a parent with optional filters
   * Returns notifications ordered by date descending (most recent first)
   */
  async getNotificationsForParent(
    parentId: string,
    filters?: NotificationFilters
  ): Promise<NotificationInfo[]> {
    // Build query
    let query = this.notificationRepository
      .createQueryBuilder('notification')
      .leftJoinAndSelect('notification.teacher', 'teacher')
      .leftJoinAndSelect('notification.subject', 'subject')
      .leftJoinAndSelect('notification.student', 'student')
      .leftJoinAndSelect('notification.course', 'course')
      .leftJoin('notification.readConfirmations', 'rc')
      .leftJoin('rc.parent', 'parent')
      .where('parent.id = :parentId', { parentId });

    // Apply filters
    if (filters?.studentId) {
      query = query.andWhere('notification.studentId = :studentId', {
        studentId: filters.studentId
      });
    }

    if (filters?.subjectId) {
      query = query.andWhere('notification.subjectId = :subjectId', {
        subjectId: filters.subjectId
      });
    }

    if (filters?.startDate) {
      query = query.andWhere('notification.sentAt >= :startDate', {
        startDate: filters.startDate
      });
    }

    if (filters?.endDate) {
      query = query.andWhere('notification.sentAt <= :endDate', {
        endDate: filters.endDate
      });
    }

    // Order by date descending
    query = query.orderBy('notification.sentAt', 'DESC');

    const notifications = await query.getMany();

    // Get read confirmations for this parent
    const notificationIds = notifications.map(n => n.id);
    const readConfirmations = notificationIds.length > 0
      ? await this.readConfirmationRepository
          .createQueryBuilder('rc')
          .where('rc.parentId = :parentId', { parentId })
          .andWhere('rc.notificationId IN (:...notificationIds)', { notificationIds })
          .getMany()
      : [];

    const confirmationMap = new Map<string, ReadConfirmation>();
    for (const rc of readConfirmations) {
      confirmationMap.set(rc.notificationId, rc);
    }

    // Map to NotificationInfo
    let result = notifications.map(notification => {
      const confirmation = confirmationMap.get(notification.id);
      return {
        id: notification.id,
        teacherId: notification.teacherId,
        teacherName: notification.teacher.fullName,
        subjectId: notification.subjectId,
        subjectName: notification.subject.name,
        studentId: notification.studentId,
        studentName: notification.student.fullName,
        courseId: notification.courseId,
        courseName: notification.course.name,
        content: notification.content,
        sentAt: notification.sentAt,
        isRead: !!confirmation?.confirmedAt,
        confirmedAt: confirmation?.confirmedAt
      };
    });

    // Apply onlyUnread filter after mapping
    if (filters?.onlyUnread) {
      result = result.filter(n => !n.isRead);
    }

    return result;
  }

  /**
   * Get notifications sent by a teacher with optional filters
   * Returns notifications ordered by date descending (most recent first)
   */
  async getNotificationsByTeacher(
    teacherId: string,
    filters?: NotificationFilters
  ): Promise<NotificationInfo[]> {
    // Build query
    let query = this.notificationRepository
      .createQueryBuilder('notification')
      .leftJoinAndSelect('notification.teacher', 'teacher')
      .leftJoinAndSelect('notification.subject', 'subject')
      .leftJoinAndSelect('notification.student', 'student')
      .leftJoinAndSelect('notification.course', 'course')
      .where('notification.teacherId = :teacherId', { teacherId });

    // Apply filters
    if (filters?.studentId) {
      query = query.andWhere('notification.studentId = :studentId', {
        studentId: filters.studentId
      });
    }

    if (filters?.subjectId) {
      query = query.andWhere('notification.subjectId = :subjectId', {
        subjectId: filters.subjectId
      });
    }

    if (filters?.startDate) {
      query = query.andWhere('notification.sentAt >= :startDate', {
        startDate: filters.startDate
      });
    }

    if (filters?.endDate) {
      query = query.andWhere('notification.sentAt <= :endDate', {
        endDate: filters.endDate
      });
    }

    // Order by date descending
    query = query.orderBy('notification.sentAt', 'DESC');

    const notifications = await query.getMany();

    // Map to NotificationInfo (for teacher view, isRead is not applicable)
    return notifications.map(notification => ({
      id: notification.id,
      teacherId: notification.teacherId,
      teacherName: notification.teacher.fullName,
      subjectId: notification.subjectId,
      subjectName: notification.subject.name,
      studentId: notification.studentId,
      studentName: notification.student.fullName,
      courseId: notification.courseId,
      courseName: notification.course.name,
      content: notification.content,
      sentAt: notification.sentAt,
      isRead: false, // Not applicable for teacher view
      confirmedAt: undefined
    }));
  }

  /**
   * Confirm reading of a notification by a parent
   * Idempotent - confirming twice has the same effect as confirming once
   */
  async confirmReading(
    notificationId: string,
    parentId: string
  ): Promise<ReadConfirmationInfo> {
    // Check if notification exists
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId }
    });
    if (!notification) {
      throw new Error('Notification not found');
    }

    // Check if parent exists
    const parent = await this.parentRepository.findOne({
      where: { id: parentId }
    });
    if (!parent) {
      throw new Error('Parent not found');
    }

    // Check if read confirmation already exists
    let readConfirmation = await this.readConfirmationRepository.findOne({
      where: { notificationId, parentId }
    });

    if (!readConfirmation) {
      throw new Error('Read confirmation record not found - parent is not a recipient of this notification');
    }

    if (readConfirmation.confirmedAt) {
      // Already confirmed - idempotent behavior
      return {
        notificationId: readConfirmation.notificationId,
        parentId: readConfirmation.parentId,
        confirmedAt: readConfirmation.confirmedAt
      };
    }

    // Update the confirmation with current timestamp
    readConfirmation.confirmedAt = new Date();
    await this.readConfirmationRepository.save(readConfirmation);

    return {
      notificationId: readConfirmation.notificationId,
      parentId: readConfirmation.parentId,
      confirmedAt: readConfirmation.confirmedAt
    };
  }

  /**
   * Get confirmation status for a notification
   * Shows which parents have confirmed reading
   */
  async getConfirmationStatus(notificationId: string): Promise<ConfirmationStatus> {
    // Check if notification exists
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId }
    });
    if (!notification) {
      throw new Error('Notification not found');
    }

    // Get all read confirmations for this notification
    const readConfirmations = await this.readConfirmationRepository.find({
      where: { notificationId }
    });

    const totalRecipients = readConfirmations.length;
    const confirmedCount = readConfirmations.filter(rc => rc.confirmedAt).length;

    return {
      notificationId,
      totalRecipients,
      confirmedCount,
      confirmations: readConfirmations.map(rc => ({
        notificationId: rc.notificationId,
        parentId: rc.parentId,
        confirmedAt: rc.confirmedAt
      }))
    };
  }
}
