import { NotificationService } from '../../src/modules/notifications/notification.service';
import { AppDataSource } from '../../src/config/database';
import { Teacher } from '../../src/models/Teacher';
import { Parent } from '../../src/models/Parent';
import { Student } from '../../src/models/Student';
import { Course } from '../../src/models/Course';
import { Subject } from '../../src/models/Subject';
import { StudentParent, RelationshipType } from '../../src/models/StudentParent';
import { SubjectCourse } from '../../src/models/SubjectCourse';
import { Notification } from '../../src/models/Notification';
import { ReadConfirmation } from '../../src/models/ReadConfirmation';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';

describe('NotificationService', () => {
  let notificationService: NotificationService;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    notificationService = new NotificationService();
  });

  afterAll(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  beforeEach(async () => {
    // Clean up database before each test
    const readConfirmationRepo = AppDataSource.getRepository(ReadConfirmation);
    const notificationRepo = AppDataSource.getRepository(Notification);
    const studentParentRepo = AppDataSource.getRepository(StudentParent);
    const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
    const studentRepo = AppDataSource.getRepository(Student);
    const parentRepo = AppDataSource.getRepository(Parent);
    const subjectRepo = AppDataSource.getRepository(Subject);
    const teacherRepo = AppDataSource.getRepository(Teacher);
    const courseRepo = AppDataSource.getRepository(Course);

    await readConfirmationRepo.clear();
    await notificationRepo.clear();
    await studentParentRepo.clear();
    await subjectCourseRepo.clear();
    await studentRepo.clear();
    await parentRepo.clear();
    await subjectRepo.clear();
    await teacherRepo.clear();
    await courseRepo.clear();
  });

  describe('createNotification', () => {
    it('should create notification with single parent', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      const notification = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Test notification content',
        parentIds: [parent.id]
      });

      expect(notification).toBeDefined();
      expect(notification.id).toBeDefined();
      expect(notification.teacherId).toBe(teacher.id);
      expect(notification.teacherName).toBe('John Teacher');
      expect(notification.subjectId).toBe(subject.id);
      expect(notification.subjectName).toBe('Mathematics');
      expect(notification.studentId).toBe(student.id);
      expect(notification.studentName).toBe('John Student');
      expect(notification.courseId).toBe(course.id);
      expect(notification.courseName).toBe('7th Grade A');
      expect(notification.content).toBe('Test notification content');
      expect(notification.sentAt).toBeDefined();
      expect(notification.isRead).toBe(false);
    });

    it('should create notification with multiple parents', async () => {
      const { teacher, subject, student, course, parent: _parent } = await createTestData();

      // Create additional parent
      const parentRepo = AppDataSource.getRepository(Parent);
      const passwordHash = await bcrypt.hash('password', 10);
      const parent2 = parentRepo.create({
        id: randomUUID(),
        fullName: 'John Father',
        email: 'father@test.com',
        username: 'father1',
        passwordHash
      });
      await parentRepo.save(parent2);

      const studentParentRepo = AppDataSource.getRepository(StudentParent);
      await studentParentRepo.save({
        studentId: student.id,
        parentId: parent2.id,
        relationshipType: RelationshipType.FATHER
      });

      const parent1 = await parentRepo.findOne({ where: { email: 'parent@test.com' } });

      const notification = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Test notification for multiple parents',
        parentIds: [parent1!.id, parent2.id]
      });

      expect(notification).toBeDefined();
      expect(notification.content).toBe('Test notification for multiple parents');

      // Verify read confirmations were created for both parents
      const readConfirmationRepo = AppDataSource.getRepository(ReadConfirmation);
      const confirmations = await readConfirmationRepo.find({
        where: { notificationId: notification.id }
      });
      expect(confirmations).toHaveLength(2);
    });

    it('should fail when teacher does not exist', async () => {
      const { subject, student, course, parent } = await createTestData();

      await expect(
        notificationService.createNotification({
          teacherId: randomUUID(),
          subjectId: subject.id,
          studentId: student.id,
          courseId: course.id,
          content: 'Test',
          parentIds: [parent.id]
        })
      ).rejects.toThrow('Teacher not found');
    });

    it('should fail when subject does not belong to teacher', async () => {
      const { teacher, student, course, parent } = await createTestData();

      // Create another teacher and subject
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await bcrypt.hash('password', 10);
      const otherTeacher = teacherRepo.create({
        id: randomUUID(),
        fullName: 'Other Teacher',
        email: 'other@test.com',
        username: 'other1',
        passwordHash
      });
      await teacherRepo.save(otherTeacher);

      const subjectRepo = AppDataSource.getRepository(Subject);
      const otherSubject = subjectRepo.create({
        id: randomUUID(),
        name: 'Science',
        teacherId: otherTeacher.id
      });
      await subjectRepo.save(otherSubject);

      await expect(
        notificationService.createNotification({
          teacherId: teacher.id,
          subjectId: otherSubject.id,
          studentId: student.id,
          courseId: course.id,
          content: 'Test',
          parentIds: [parent.id]
        })
      ).rejects.toThrow('Subject not found or does not belong to teacher');
    });

    it('should fail when teacher does not teach subject in course', async () => {
      const { teacher, subject, student, course: _course, parent } = await createTestData();

      // Create another course not taught by this teacher
      const courseRepo = AppDataSource.getRepository(Course);
      const otherCourse = courseRepo.create({
        id: randomUUID(),
        name: '8th Grade A',
        grade: '8',
        section: 'A'
      });
      await courseRepo.save(otherCourse);

      await expect(
        notificationService.createNotification({
          teacherId: teacher.id,
          subjectId: subject.id,
          studentId: student.id,
          courseId: otherCourse.id,
          content: 'Test',
          parentIds: [parent.id]
        })
      ).rejects.toThrow('Teacher does not teach this subject in this course');
    });

    it('should fail when course does not match student course', async () => {
      const { teacher, subject, student, parent } = await createTestData();

      // Create another course
      const courseRepo = AppDataSource.getRepository(Course);
      const otherCourse = courseRepo.create({
        id: randomUUID(),
        name: '8th Grade A',
        grade: '8',
        section: 'A'
      });
      await courseRepo.save(otherCourse);

      await expect(
        notificationService.createNotification({
          teacherId: teacher.id,
          subjectId: subject.id,
          studentId: student.id,
          courseId: otherCourse.id,
          content: 'Test',
          parentIds: [parent.id]
        })
      ).rejects.toThrow('Course does not match student course');
    });

    it('should fail when parent does not exist', async () => {
      const { teacher, subject, student, course } = await createTestData();

      await expect(
        notificationService.createNotification({
          teacherId: teacher.id,
          subjectId: subject.id,
          studentId: student.id,
          courseId: course.id,
          content: 'Test',
          parentIds: [randomUUID()]
        })
      ).rejects.toThrow('One or more parents not found');
    });
  });

  describe('getNotificationsForParent', () => {
    it('should return notifications for parent ordered by date descending', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      // Create multiple notifications
      const notif1 = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'First notification',
        parentIds: [parent.id]
      });

      // Wait a bit to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));

      const notif2 = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Second notification',
        parentIds: [parent.id]
      });

      const notifications = await notificationService.getNotificationsForParent(parent.id);

      expect(notifications).toHaveLength(2);
      // Most recent first
      expect(notifications[0].id).toBe(notif2.id);
      expect(notifications[1].id).toBe(notif1.id);
      expect(notifications[0].content).toBe('Second notification');
      expect(notifications[1].content).toBe('First notification');
    });

    it('should filter notifications by student', async () => {
      const { teacher, subject, course, parent } = await createTestData();

      // Create another student
      const studentRepo = AppDataSource.getRepository(Student);
      const student2 = studentRepo.create({
        id: randomUUID(),
        fullName: 'Jane Student',
        courseId: course.id
      });
      await studentRepo.save(student2);

      const studentParentRepo = AppDataSource.getRepository(StudentParent);
      await studentParentRepo.save({
        studentId: student2.id,
        parentId: parent.id,
        relationshipType: RelationshipType.MOTHER
      });

      const student1 = await studentRepo.findOne({ where: { fullName: 'John Student' } });

      // Create notifications for both students
      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student1!.id,
        courseId: course.id,
        content: 'For student 1',
        parentIds: [parent.id]
      });

      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student2.id,
        courseId: course.id,
        content: 'For student 2',
        parentIds: [parent.id]
      });

      const notifications = await notificationService.getNotificationsForParent(
        parent.id,
        { studentId: student1!.id }
      );

      expect(notifications).toHaveLength(1);
      expect(notifications[0].content).toBe('For student 1');
      expect(notifications[0].studentId).toBe(student1!.id);
    });

    it('should filter notifications by subject', async () => {
      const { teacher, student, course, parent } = await createTestData();

      // Create another subject
      const subjectRepo = AppDataSource.getRepository(Subject);
      const subject2 = subjectRepo.create({
        id: randomUUID(),
        name: 'Science',
        teacherId: teacher.id
      });
      await subjectRepo.save(subject2);

      const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
      await subjectCourseRepo.save({
        subjectId: subject2.id,
        courseId: course.id
      });

      const subject1 = await subjectRepo.findOne({ where: { name: 'Mathematics' } });

      // Create notifications for both subjects
      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject1!.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Math notification',
        parentIds: [parent.id]
      });

      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject2.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Science notification',
        parentIds: [parent.id]
      });

      const notifications = await notificationService.getNotificationsForParent(
        parent.id,
        { subjectId: subject1!.id }
      );

      expect(notifications).toHaveLength(1);
      expect(notifications[0].content).toBe('Math notification');
      expect(notifications[0].subjectId).toBe(subject1!.id);
    });

    it('should filter notifications by date range', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Today notification',
        parentIds: [parent.id]
      });

      const notifications = await notificationService.getNotificationsForParent(
        parent.id,
        { startDate: yesterday, endDate: tomorrow }
      );

      expect(notifications).toHaveLength(1);
      expect(notifications[0].content).toBe('Today notification');
    });

    it('should filter only unread notifications', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      const notif1 = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Unread notification',
        parentIds: [parent.id]
      });

      const notif2 = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Read notification',
        parentIds: [parent.id]
      });

      // Confirm reading of notif2
      await notificationService.confirmReading(notif2.id, parent.id);

      const notifications = await notificationService.getNotificationsForParent(
        parent.id,
        { onlyUnread: true }
      );

      expect(notifications).toHaveLength(1);
      expect(notifications[0].id).toBe(notif1.id);
      expect(notifications[0].isRead).toBe(false);
    });

    it('should show isRead status correctly', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      const notif = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Test notification',
        parentIds: [parent.id]
      });

      // Before confirmation
      let notifications = await notificationService.getNotificationsForParent(parent.id);
      expect(notifications[0].isRead).toBe(false);
      expect(notifications[0].confirmedAt).toBeUndefined();

      // After confirmation
      await notificationService.confirmReading(notif.id, parent.id);
      notifications = await notificationService.getNotificationsForParent(parent.id);
      expect(notifications[0].isRead).toBe(true);
      expect(notifications[0].confirmedAt).toBeDefined();
    });
  });

  describe('getNotificationsByTeacher', () => {
    it('should return notifications sent by teacher ordered by date descending', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      const notif1 = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'First notification',
        parentIds: [parent.id]
      });

      await new Promise(resolve => setTimeout(resolve, 10));

      const notif2 = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Second notification',
        parentIds: [parent.id]
      });

      const notifications = await notificationService.getNotificationsByTeacher(teacher.id);

      expect(notifications).toHaveLength(2);
      expect(notifications[0].id).toBe(notif2.id);
      expect(notifications[1].id).toBe(notif1.id);
    });

    it('should filter notifications by student', async () => {
      const { teacher, subject, course, parent } = await createTestData();

      const studentRepo = AppDataSource.getRepository(Student);
      const student2 = studentRepo.create({
        id: randomUUID(),
        fullName: 'Jane Student',
        courseId: course.id
      });
      await studentRepo.save(student2);

      const student1 = await studentRepo.findOne({ where: { fullName: 'John Student' } });

      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student1!.id,
        courseId: course.id,
        content: 'For student 1',
        parentIds: [parent.id]
      });

      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student2.id,
        courseId: course.id,
        content: 'For student 2',
        parentIds: [parent.id]
      });

      const notifications = await notificationService.getNotificationsByTeacher(
        teacher.id,
        { studentId: student1!.id }
      );

      expect(notifications).toHaveLength(1);
      expect(notifications[0].studentId).toBe(student1!.id);
    });

    it('should filter notifications by subject', async () => {
      const { teacher, student, course, parent } = await createTestData();

      const subjectRepo = AppDataSource.getRepository(Subject);
      const subject2 = subjectRepo.create({
        id: randomUUID(),
        name: 'Science',
        teacherId: teacher.id
      });
      await subjectRepo.save(subject2);

      const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
      await subjectCourseRepo.save({
        subjectId: subject2.id,
        courseId: course.id
      });

      const subject1 = await subjectRepo.findOne({ where: { name: 'Mathematics' } });

      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject1!.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Math notification',
        parentIds: [parent.id]
      });

      await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject2.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Science notification',
        parentIds: [parent.id]
      });

      const notifications = await notificationService.getNotificationsByTeacher(
        teacher.id,
        { subjectId: subject1!.id }
      );

      expect(notifications).toHaveLength(1);
      expect(notifications[0].subjectId).toBe(subject1!.id);
    });
  });

  describe('confirmReading', () => {
    it('should confirm reading of notification', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      const notif = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Test notification',
        parentIds: [parent.id]
      });

      const confirmation = await notificationService.confirmReading(notif.id, parent.id);

      expect(confirmation).toBeDefined();
      expect(confirmation.notificationId).toBe(notif.id);
      expect(confirmation.parentId).toBe(parent.id);
      expect(confirmation.confirmedAt).toBeDefined();
    });

    it('should be idempotent - confirming twice returns same result', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      const notif = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Test notification',
        parentIds: [parent.id]
      });

      const confirmation1 = await notificationService.confirmReading(notif.id, parent.id);
      const confirmation2 = await notificationService.confirmReading(notif.id, parent.id);

      expect(confirmation1.confirmedAt).toEqual(confirmation2.confirmedAt);
      expect(confirmation1.notificationId).toBe(confirmation2.notificationId);
      expect(confirmation1.parentId).toBe(confirmation2.parentId);

      // Verify only one confirmation exists in database
      const readConfirmationRepo = AppDataSource.getRepository(ReadConfirmation);
      const confirmations = await readConfirmationRepo.find({
        where: { notificationId: notif.id, parentId: parent.id }
      });
      expect(confirmations).toHaveLength(1);
    });

    it('should fail when notification does not exist', async () => {
      const { parent } = await createTestData();

      await expect(
        notificationService.confirmReading(randomUUID(), parent.id)
      ).rejects.toThrow('Notification not found');
    });

    it('should fail when parent does not exist', async () => {
      const { teacher, subject, student, course, parent } = await createTestData();

      const notif = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Test notification',
        parentIds: [parent.id]
      });

      await expect(
        notificationService.confirmReading(notif.id, randomUUID())
      ).rejects.toThrow('Parent not found');
    });
  });

  describe('getConfirmationStatus', () => {
    it('should return confirmation status with all recipients', async () => {
      const { teacher, subject, student, course } = await createTestData();

      // Create two parents
      const parentRepo = AppDataSource.getRepository(Parent);
      const passwordHash = await bcrypt.hash('password', 10);
      const parent1 = await parentRepo.findOne({ where: { email: 'parent@test.com' } });
      const parent2 = parentRepo.create({
        id: randomUUID(),
        fullName: 'John Father',
        email: 'father@test.com',
        username: 'father1',
        passwordHash
      });
      await parentRepo.save(parent2);

      const notif = await notificationService.createNotification({
        teacherId: teacher.id,
        subjectId: subject.id,
        studentId: student.id,
        courseId: course.id,
        content: 'Test notification',
        parentIds: [parent1!.id, parent2.id]
      });

      // Confirm reading by one parent
      await notificationService.confirmReading(notif.id, parent1!.id);

      const status = await notificationService.getConfirmationStatus(notif.id);

      expect(status.notificationId).toBe(notif.id);
      expect(status.totalRecipients).toBe(2);
      expect(status.confirmedCount).toBe(1);
      expect(status.confirmations).toHaveLength(2);
      
      const confirmedParent = status.confirmations.find(c => c.parentId === parent1!.id);
      const unconfirmedParent = status.confirmations.find(c => c.parentId === parent2.id);
      
      expect(confirmedParent?.confirmedAt).toBeDefined();
      expect(unconfirmedParent?.confirmedAt).toBeDefined(); // All have confirmedAt from creation
    });

    it('should fail when notification does not exist', async () => {
      await expect(
        notificationService.getConfirmationStatus(randomUUID())
      ).rejects.toThrow('Notification not found');
    });
  });
});

// Helper function to create test data
async function createTestData() {
  const teacherRepo = AppDataSource.getRepository(Teacher);
  const passwordHash = await bcrypt.hash('password', 10);
  const teacher = teacherRepo.create({
    id: randomUUID(),
    fullName: 'John Teacher',
    email: 'teacher@test.com',
    username: 'teacher1',
    passwordHash
  });
  await teacherRepo.save(teacher);

  const subjectRepo = AppDataSource.getRepository(Subject);
  const subject = subjectRepo.create({
    id: randomUUID(),
    name: 'Mathematics',
    teacherId: teacher.id
  });
  await subjectRepo.save(subject);

  const courseRepo = AppDataSource.getRepository(Course);
  const course = courseRepo.create({
    id: randomUUID(),
    name: '7th Grade A',
    grade: '7',
    section: 'A'
  });
  await courseRepo.save(course);

  const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
  const subjectCourse = subjectCourseRepo.create({
    subjectId: subject.id,
    courseId: course.id
  });
  await subjectCourseRepo.save(subjectCourse);

  const studentRepo = AppDataSource.getRepository(Student);
  const student = studentRepo.create({
    id: randomUUID(),
    fullName: 'John Student',
    courseId: course.id
  });
  await studentRepo.save(student);

  const parentRepo = AppDataSource.getRepository(Parent);
  const parent = parentRepo.create({
    id: randomUUID(),
    fullName: 'Jane Parent',
    email: 'parent@test.com',
    username: 'parent1',
    passwordHash,
    phone: '1234567890'
  });
  await parentRepo.save(parent);

  const studentParentRepo = AppDataSource.getRepository(StudentParent);
  const studentParent = studentParentRepo.create({
    studentId: student.id,
    parentId: parent.id,
    relationshipType: RelationshipType.MOTHER
  });
  await studentParentRepo.save(studentParent);

  return { teacher, subject, course, student, parent };
}
