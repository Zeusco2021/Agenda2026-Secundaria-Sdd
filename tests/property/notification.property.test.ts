import * as fc from 'fast-check';
import { NotificationService } from '../../src/modules/notifications/notification.service';
import { AppDataSource } from '../../src/config/database';
import { Teacher } from '../../src/models/Teacher';
import { Parent } from '../../src/models/Parent';
import { Student } from '../../src/models/Student';
import { Course } from '../../src/models/Course';
import { Subject } from '../../src/models/Subject';
import { SubjectCourse } from '../../src/models/SubjectCourse';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';

// Property-based tests for notification module
describe('Notification Module - Property Tests', () => {
  let notificationService: NotificationService;

  beforeAll(async () => {
    // Initialize database connection
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    notificationService = new NotificationService();
  });

  afterAll(async () => {
    // Close database connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  beforeEach(async () => {
    // Clean up database before each test - order matters due to foreign keys
    await AppDataSource.createQueryBuilder().delete().from('ReadConfirmation').execute();
    await AppDataSource.createQueryBuilder().delete().from('Notification').execute();
    await AppDataSource.createQueryBuilder().delete().from('StudentParent').execute();
    await AppDataSource.createQueryBuilder().delete().from('SubjectCourse').execute();
    await AppDataSource.createQueryBuilder().delete().from('Student').execute();
    await AppDataSource.createQueryBuilder().delete().from('Parent').execute();
    await AppDataSource.createQueryBuilder().delete().from('Subject').execute();
    await AppDataSource.createQueryBuilder().delete().from('Teacher').execute();
    await AppDataSource.createQueryBuilder().delete().from('Course').execute();
  });

  // Arbitrary generator for notification content (10-1000 characters)
  const arbitraryNotificationContent = () => fc.string({ 
    minLength: 10, 
    maxLength: 1000 
  }).map(s => {
    // Ensure content has some meaningful characters
    const cleaned = s.trim();
    return cleaned.length >= 10 ? cleaned : 'Important notification about student progress and behavior in class.';
  });

  /**
   * **Validates: Requirements 2.1**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 4: Notificaciones preservan el contenido especificado
   * 
   * Property: For ANY notification created with specific content, when retrieving that notification,
   * the content must be identical to what was specified during creation.
   */
  test('Property 4: Notificaciones preservan el contenido especificado', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    await fc.assert(
      fc.asyncProperty(
        arbitraryNotificationContent(),
        async (notificationContent) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);

          let teacherId: string | null = null;
          let parentId: string | null = null;
          let studentId: string | null = null;
          let courseId: string | null = null;
          let subjectId: string | null = null;
          let notificationId: string | null = null;

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: 'Teacher Test',
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: 'Test Course',
              grade: '1',
              section: 'A'
            });
            await courseRepo.save(course);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: 'Test Subject',
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: 'Student Test',
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create parent
            parentId = randomUUID();
            const parent = parentRepo.create({
              id: parentId,
              fullName: 'Parent Test',
              email: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await parentRepo.save(parent);

            // Create notification with the generated content
            const createdNotification = await notificationService.createNotification({
              teacherId: teacherId,
              subjectId: subjectId,
              studentId: studentId,
              courseId: courseId,
              content: notificationContent,
              parentIds: [parentId]
            });

            notificationId = createdNotification.id;

            // PROPERTY VERIFICATION:
            // The content returned immediately after creation must match
            expect(createdNotification.content).toBe(notificationContent);

            // Retrieve the notification for the parent
            const parentNotifications = await notificationService.getNotificationsForParent(parentId);

            // Verify the notification was retrieved
            expect(parentNotifications).toHaveLength(1);
            const retrievedNotification = parentNotifications[0];

            // PROPERTY VERIFICATION:
            // The content retrieved must be identical to the original content
            expect(retrievedNotification.content).toBe(notificationContent);
            expect(retrievedNotification.id).toBe(notificationId);

            // Also verify by retrieving through teacher's notifications
            const teacherNotifications = await notificationService.getNotificationsByTeacher(teacherId);
            expect(teacherNotifications).toHaveLength(1);
            const teacherRetrievedNotification = teacherNotifications[0];

            // PROPERTY VERIFICATION:
            // Content must be preserved regardless of retrieval method
            expect(teacherRetrievedNotification.content).toBe(notificationContent);
            expect(teacherRetrievedNotification.id).toBe(notificationId);

          } finally {
            // Clean up
            try {
              if (notificationId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              if (parentId) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 2.2, 2.5, 3.1**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 5: Notificaciones se entregan a todos los padres destinatarios
   * 
   * Property: For ANY notification sent to a set of parent recipients, ALL of those parents
   * must be able to retrieve the notification in their received notifications list.
   */
  test('Property 5: Notificaciones se entregan a todos los padres destinatarios', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for number of parents (1-5)
    const arbitraryParentCount = () => fc.integer({ min: 1, max: 5 });

    await fc.assert(
      fc.asyncProperty(
        arbitraryParentCount(),
        arbitraryNotificationContent(),
        async (parentCount, notificationContent) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
          const studentParentRepo = AppDataSource.getRepository('StudentParent');

          let teacherId: string | null = null;
          const parentIds: string[] = [];
          let studentId: string | null = null;
          let courseId: string | null = null;
          let subjectId: string | null = null;
          let notificationId: string | null = null;

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: 'Teacher Test',
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: 'Test Course',
              grade: '1',
              section: 'A'
            });
            await courseRepo.save(course);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: 'Test Subject',
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: 'Student Test',
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create multiple parents
            for (let i = 0; i < parentCount; i++) {
              const parentId = randomUUID();
              const parent = parentRepo.create({
                id: parentId,
                fullName: `Parent Test ${i}`,
                email: `parent_${Date.now()}_${i}_${Math.random().toString(36).substring(7)}@test.com`,
                username: `parent_${Date.now()}_${i}_${Math.random().toString(36).substring(7)}`,
                passwordHash: passwordHash
              });
              await parentRepo.save(parent);
              parentIds.push(parentId);

              // Associate parent with student
              await studentParentRepo.save({
                studentId: studentId,
                parentId: parentId,
                relationshipType: 'FATHER'
              });
            }

            // Create notification with ALL parents as recipients
            const createdNotification = await notificationService.createNotification({
              teacherId: teacherId,
              subjectId: subjectId,
              studentId: studentId,
              courseId: courseId,
              content: notificationContent,
              parentIds: parentIds
            });

            notificationId = createdNotification.id;

            // PROPERTY VERIFICATION:
            // ALL parents must be able to retrieve the notification
            for (const parentId of parentIds) {
              const parentNotifications = await notificationService.getNotificationsForParent(parentId);

              // Verify the parent received the notification
              expect(parentNotifications.length).toBeGreaterThanOrEqual(1);

              // Find the specific notification we created
              const receivedNotification = parentNotifications.find(n => n.id === notificationId);

              // PROPERTY VERIFICATION:
              // The notification must be present in this parent's list
              expect(receivedNotification).toBeDefined();
              expect(receivedNotification?.id).toBe(notificationId);
              expect(receivedNotification?.content).toBe(notificationContent);
              expect(receivedNotification?.teacherId).toBe(teacherId);
              expect(receivedNotification?.studentId).toBe(studentId);
            }

            // Additional verification: count total recipients
            // The notification should have been delivered to exactly parentCount recipients
            let totalRecipientsWithNotification = 0;
            for (const parentId of parentIds) {
              const parentNotifications = await notificationService.getNotificationsForParent(parentId);
              if (parentNotifications.some(n => n.id === notificationId)) {
                totalRecipientsWithNotification++;
              }
            }

            // PROPERTY VERIFICATION:
            // The number of parents who received the notification must equal the number of intended recipients
            expect(totalRecipientsWithNotification).toBe(parentCount);

          } finally {
            // Clean up
            try {
              if (notificationId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              if (studentId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              for (const parentId of parentIds) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 2.3, 2.4, 3.3, 7.2, 8.2**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 6: Notificaciones incluyen datos contextuales completos
   * 
   * Property: For ANY notification created, the system must automatically associate and store
   * the IDs and names of: teacher sender, subject, student, course, and send date,
   * and these data must be present when retrieving the notification.
   */
  test('Property 6: Notificaciones incluyen datos contextuales completos', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generators for contextual data
    const arbitraryName = () => fc.string({ minLength: 3, maxLength: 50 }).map(s => {
      const cleaned = s.trim();
      return cleaned.length >= 3 ? cleaned : 'Test Name';
    });

    const arbitraryGrade = () => fc.integer({ min: 1, max: 6 }).map(n => n.toString());
    const arbitrarySection = () => fc.constantFrom('A', 'B', 'C', 'D');

    await fc.assert(
      fc.asyncProperty(
        arbitraryName(), // teacherName
        arbitraryName(), // subjectName
        arbitraryName(), // studentName
        arbitraryName(), // courseName
        arbitraryGrade(), // grade
        arbitrarySection(), // section
        arbitraryNotificationContent(),
        async (teacherName, subjectName, studentName, courseName, grade, section, notificationContent) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
          const studentParentRepo = AppDataSource.getRepository('StudentParent');

          let teacherId: string | null = null;
          let parentId: string | null = null;
          let studentId: string | null = null;
          let courseId: string | null = null;
          let subjectId: string | null = null;
          let notificationId: string | null = null;
          const creationTime = new Date();

          try {
            // Create teacher with specific name
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: teacherName,
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course with specific name, grade, and section
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: courseName,
              grade: grade,
              section: section
            });
            await courseRepo.save(course);

            // Create subject with specific name
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: subjectName,
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create student with specific name
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: studentName,
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create parent
            parentId = randomUUID();
            const parent = parentRepo.create({
              id: parentId,
              fullName: 'Parent Test',
              email: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await parentRepo.save(parent);

            // Associate parent with student
            await studentParentRepo.save({
              studentId: studentId,
              parentId: parentId,
              relationshipType: 'FATHER'
            });

            // Create notification
            const createdNotification = await notificationService.createNotification({
              teacherId: teacherId,
              subjectId: subjectId,
              studentId: studentId,
              courseId: courseId,
              content: notificationContent,
              parentIds: [parentId]
            });

            notificationId = createdNotification.id;

            // PROPERTY VERIFICATION 1: Notification returned from creation includes all contextual data
            expect(createdNotification.teacherId).toBe(teacherId);
            expect(createdNotification.teacherName).toBe(teacherName);
            expect(createdNotification.subjectId).toBe(subjectId);
            expect(createdNotification.subjectName).toBe(subjectName);
            expect(createdNotification.studentId).toBe(studentId);
            expect(createdNotification.studentName).toBe(studentName);
            expect(createdNotification.courseId).toBe(courseId);
            expect(createdNotification.courseName).toBe(courseName);
            expect(createdNotification.sentAt).toBeDefined();
            expect(createdNotification.sentAt).toBeInstanceOf(Date);
            // Verify sentAt is close to creation time (within 5 seconds)
            const timeDiff = Math.abs(createdNotification.sentAt.getTime() - creationTime.getTime());
            expect(timeDiff).toBeLessThan(5000);

            // PROPERTY VERIFICATION 2: Notification retrieved by parent includes all contextual data
            const parentNotifications = await notificationService.getNotificationsForParent(parentId);
            expect(parentNotifications).toHaveLength(1);
            const parentNotification = parentNotifications[0];

            expect(parentNotification.id).toBe(notificationId);
            expect(parentNotification.teacherId).toBe(teacherId);
            expect(parentNotification.teacherName).toBe(teacherName);
            expect(parentNotification.subjectId).toBe(subjectId);
            expect(parentNotification.subjectName).toBe(subjectName);
            expect(parentNotification.studentId).toBe(studentId);
            expect(parentNotification.studentName).toBe(studentName);
            expect(parentNotification.courseId).toBe(courseId);
            expect(parentNotification.courseName).toBe(courseName);
            expect(parentNotification.content).toBe(notificationContent);
            expect(parentNotification.sentAt).toBeDefined();
            expect(parentNotification.sentAt).toBeInstanceOf(Date);

            // PROPERTY VERIFICATION 3: Notification retrieved by teacher includes all contextual data
            const teacherNotifications = await notificationService.getNotificationsByTeacher(teacherId);
            expect(teacherNotifications).toHaveLength(1);
            const teacherNotification = teacherNotifications[0];

            expect(teacherNotification.id).toBe(notificationId);
            expect(teacherNotification.teacherId).toBe(teacherId);
            expect(teacherNotification.teacherName).toBe(teacherName);
            expect(teacherNotification.subjectId).toBe(subjectId);
            expect(teacherNotification.subjectName).toBe(subjectName);
            expect(teacherNotification.studentId).toBe(studentId);
            expect(teacherNotification.studentName).toBe(studentName);
            expect(teacherNotification.courseId).toBe(courseId);
            expect(teacherNotification.courseName).toBe(courseName);
            expect(teacherNotification.content).toBe(notificationContent);
            expect(teacherNotification.sentAt).toBeDefined();
            expect(teacherNotification.sentAt).toBeInstanceOf(Date);

            // PROPERTY VERIFICATION 4: All contextual data is non-empty and meaningful
            expect(teacherNotification.teacherName.length).toBeGreaterThan(0);
            expect(teacherNotification.subjectName.length).toBeGreaterThan(0);
            expect(teacherNotification.studentName.length).toBeGreaterThan(0);
            expect(teacherNotification.courseName.length).toBeGreaterThan(0);

          } finally {
            // Clean up
            try {
              if (notificationId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              if (studentId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              if (parentId) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 3.2**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 7: Notificaciones de padres están ordenadas por fecha
   * 
   * Property: For ANY parent with multiple received notifications, when querying their notification list,
   * the notifications must be ordered by send date in descending order (most recent first).
   */
  test('Property 7: Notificaciones de padres están ordenadas por fecha', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for number of notifications (2-10)
    const arbitraryNotificationCount = () => fc.integer({ min: 2, max: 10 });

    await fc.assert(
      fc.asyncProperty(
        arbitraryNotificationCount(),
        async (notificationCount) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
          const studentParentRepo = AppDataSource.getRepository('StudentParent');

          let teacherId: string | null = null;
          let parentId: string | null = null;
          let studentId: string | null = null;
          let courseId: string | null = null;
          let subjectId: string | null = null;
          const notificationIds: string[] = [];
          const expectedDates: Date[] = [];

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: 'Teacher Test',
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: 'Test Course',
              grade: '1',
              section: 'A'
            });
            await courseRepo.save(course);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: 'Test Subject',
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: 'Student Test',
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create parent
            parentId = randomUUID();
            const parent = parentRepo.create({
              id: parentId,
              fullName: 'Parent Test',
              email: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await parentRepo.save(parent);

            // Associate parent with student
            await studentParentRepo.save({
              studentId: studentId,
              parentId: parentId,
              relationshipType: 'FATHER'
            });

            // Create multiple notifications with different timestamps
            // We'll create them with deliberate time differences to ensure ordering is testable
            const baseTime = new Date();
            for (let i = 0; i < notificationCount; i++) {
              // Create notifications with timestamps spread across different times
              // Each notification is 1 second apart to ensure distinct ordering
              const notificationTime = new Date(baseTime.getTime() + (i * 1000));
              expectedDates.push(notificationTime);

              const createdNotification = await notificationService.createNotification({
                teacherId: teacherId,
                subjectId: subjectId,
                studentId: studentId,
                courseId: courseId,
                content: `Notification ${i} sent at ${notificationTime.toISOString()}`,
                parentIds: [parentId]
              });

              notificationIds.push(createdNotification.id);

              // Small delay to ensure timestamps are different
              await new Promise(resolve => setTimeout(resolve, 100));
            }

            // Retrieve notifications for the parent
            const parentNotifications = await notificationService.getNotificationsForParent(parentId);

            // PROPERTY VERIFICATION 1: All notifications were retrieved
            expect(parentNotifications.length).toBe(notificationCount);

            // PROPERTY VERIFICATION 2: Notifications are ordered by sentAt in descending order (most recent first)
            for (let i = 0; i < parentNotifications.length - 1; i++) {
              const currentNotification = parentNotifications[i];
              const nextNotification = parentNotifications[i + 1];

              // Current notification's sentAt should be >= next notification's sentAt
              expect(currentNotification.sentAt.getTime()).toBeGreaterThanOrEqual(
                nextNotification.sentAt.getTime()
              );
            }

            // PROPERTY VERIFICATION 3: The first notification should be the most recent
            // and the last should be the oldest
            const firstNotification = parentNotifications[0];
            const lastNotification = parentNotifications[parentNotifications.length - 1];

            // First notification should have the latest timestamp
            expect(firstNotification.sentAt.getTime()).toBeGreaterThanOrEqual(
              lastNotification.sentAt.getTime()
            );

            // PROPERTY VERIFICATION 4: Verify strict descending order (no equal timestamps)
            // Since we created notifications with deliberate time differences,
            // each should be strictly greater than the next
            const timestamps = parentNotifications.map(n => n.sentAt.getTime());
            const sortedDescending = [...timestamps].sort((a, b) => b - a);
            
            // The retrieved timestamps should match the sorted descending order
            expect(timestamps).toEqual(sortedDescending);

          } finally {
            // Clean up
            try {
              for (const notificationId of notificationIds) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              if (studentId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              if (parentId) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 3.4**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 8: Notificaciones tienen estado de lectura
   * 
   * Property: For ANY notification, the system must maintain a field indicating whether it has been
   * confirmed as read (isRead or confirmedAt), allowing distinction between read and unread notifications.
   */
  test('Property 8: Notificaciones tienen estado de lectura', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    await fc.assert(
      fc.asyncProperty(
        arbitraryNotificationContent(),
        fc.boolean(), // Whether to confirm reading or not
        async (notificationContent, shouldConfirm) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
          const studentParentRepo = AppDataSource.getRepository('StudentParent');

          let teacherId: string | null = null;
          let parentId: string | null = null;
          let studentId: string | null = null;
          let courseId: string | null = null;
          let subjectId: string | null = null;
          let notificationId: string | null = null;

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: 'Teacher Test',
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: 'Test Course',
              grade: '1',
              section: 'A'
            });
            await courseRepo.save(course);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: 'Test Subject',
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: 'Student Test',
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create parent
            parentId = randomUUID();
            const parent = parentRepo.create({
              id: parentId,
              fullName: 'Parent Test',
              email: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await parentRepo.save(parent);

            // Associate parent with student
            await studentParentRepo.save({
              studentId: studentId,
              parentId: parentId,
              relationshipType: 'FATHER'
            });

            // Create notification
            const createdNotification = await notificationService.createNotification({
              teacherId: teacherId,
              subjectId: subjectId,
              studentId: studentId,
              courseId: courseId,
              content: notificationContent,
              parentIds: [parentId]
            });

            notificationId = createdNotification.id;

            // PROPERTY VERIFICATION 1: Newly created notification has read status fields
            expect(createdNotification.isRead).toBeDefined();
            expect(typeof createdNotification.isRead).toBe('boolean');
            // New notifications should be unread
            expect(createdNotification.isRead).toBe(false);
            // confirmedAt should be null or undefined for unread notifications
            expect(createdNotification.confirmedAt).toBeFalsy();

            // Optionally confirm reading based on the generated boolean
            if (shouldConfirm) {
              const confirmationTime = new Date();
              await notificationService.confirmReading(notificationId, parentId);

              // Small delay to ensure database update completes
              await new Promise(resolve => setTimeout(resolve, 50));

              // Retrieve notification after confirmation
              const notificationsAfterConfirm = await notificationService.getNotificationsForParent(parentId);
              const confirmedNotification = notificationsAfterConfirm.find(n => n.id === notificationId);

              // PROPERTY VERIFICATION 2: After confirmation, notification has read status
              expect(confirmedNotification).toBeDefined();
              expect(confirmedNotification!.isRead).toBeDefined();
              expect(typeof confirmedNotification!.isRead).toBe('boolean');
              expect(confirmedNotification!.isRead).toBe(true);

              // PROPERTY VERIFICATION 3: After confirmation, confirmedAt timestamp exists
              expect(confirmedNotification!.confirmedAt).toBeDefined();
              expect(confirmedNotification!.confirmedAt).toBeInstanceOf(Date);
              
              // Verify confirmedAt is close to confirmation time (within 5 seconds)
              const timeDiff = Math.abs(confirmedNotification!.confirmedAt!.getTime() - confirmationTime.getTime());
              expect(timeDiff).toBeLessThan(5000);

              // PROPERTY VERIFICATION 4: isRead and confirmedAt are consistent
              // If isRead is true, confirmedAt must be defined
              // If isRead is false, confirmedAt must be undefined
              expect(confirmedNotification!.isRead).toBe(!!confirmedNotification!.confirmedAt);
            } else {
              // Retrieve notification without confirmation
              const unreadNotifications = await notificationService.getNotificationsForParent(parentId);
              const unreadNotification = unreadNotifications.find(n => n.id === notificationId);

              // PROPERTY VERIFICATION 5: Unconfirmed notification maintains unread status
              expect(unreadNotification).toBeDefined();
              expect(unreadNotification!.isRead).toBeDefined();
              expect(typeof unreadNotification!.isRead).toBe('boolean');
              expect(unreadNotification!.isRead).toBe(false);
              // confirmedAt should be null or undefined for unread notifications
              expect(unreadNotification!.confirmedAt).toBeFalsy();

              // PROPERTY VERIFICATION 6: isRead and confirmedAt are consistent for unread
              expect(unreadNotification!.isRead).toBe(!!unreadNotification!.confirmedAt);
            }

            // PROPERTY VERIFICATION 7: Can filter by unread status
            const unreadNotifications = await notificationService.getNotificationsForParent(parentId, {
              onlyUnread: true
            });

            if (shouldConfirm) {
              // If confirmed, the notification should NOT appear in unread filter
              const foundInUnread = unreadNotifications.some(n => n.id === notificationId);
              expect(foundInUnread).toBe(false);
            } else {
              // If not confirmed, the notification SHOULD appear in unread filter
              const foundInUnread = unreadNotifications.some(n => n.id === notificationId);
              expect(foundInUnread).toBe(true);
            }

          } finally {
            // Clean up
            try {
              if (notificationId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              if (studentId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              if (parentId) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 4.2**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 9: Confirmación de lectura registra timestamp
   * 
   * Property: For ANY read confirmation performed by a parent, the system must record
   * the exact date and time (confirmedAt) when the confirmation was made.
   */
  test('Property 9: Confirmación de lectura registra timestamp', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    await fc.assert(
      fc.asyncProperty(
        arbitraryNotificationContent(),
        async (notificationContent) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
          const studentParentRepo = AppDataSource.getRepository('StudentParent');

          let teacherId: string | null = null;
          let parentId: string | null = null;
          let studentId: string | null = null;
          let courseId: string | null = null;
          let subjectId: string | null = null;
          let notificationId: string | null = null;

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: 'Teacher Test',
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: 'Test Course',
              grade: '1',
              section: 'A'
            });
            await courseRepo.save(course);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: 'Test Subject',
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: 'Student Test',
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create parent
            parentId = randomUUID();
            const parent = parentRepo.create({
              id: parentId,
              fullName: 'Parent Test',
              email: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await parentRepo.save(parent);

            // Associate parent with student
            await studentParentRepo.save({
              studentId: studentId,
              parentId: parentId,
              relationshipType: 'FATHER'
            });

            // Create notification
            const createdNotification = await notificationService.createNotification({
              teacherId: teacherId,
              subjectId: subjectId,
              studentId: studentId,
              courseId: courseId,
              content: notificationContent,
              parentIds: [parentId]
            });

            notificationId = createdNotification.id;

            // PROPERTY VERIFICATION 1: Before confirmation, confirmedAt should not exist
            const notificationsBeforeConfirm = await notificationService.getNotificationsForParent(parentId);
            const notificationBeforeConfirm = notificationsBeforeConfirm.find(n => n.id === notificationId);
            expect(notificationBeforeConfirm).toBeDefined();
            expect(notificationBeforeConfirm!.confirmedAt).toBeFalsy();

            // Record the time just before confirmation
            const timeBeforeConfirmation = new Date();

            // Perform the read confirmation
            const confirmation = await notificationService.confirmReading(notificationId, parentId);

            // Record the time just after confirmation
            const timeAfterConfirmation = new Date();

            // PROPERTY VERIFICATION 2: Confirmation result includes confirmedAt timestamp
            expect(confirmation).toBeDefined();
            expect(confirmation.confirmedAt).toBeDefined();
            expect(confirmation.confirmedAt).toBeInstanceOf(Date);
            expect(confirmation.notificationId).toBe(notificationId);
            expect(confirmation.parentId).toBe(parentId);

            // PROPERTY VERIFICATION 3: confirmedAt timestamp is within reasonable time window
            // The timestamp should be between timeBeforeConfirmation and timeAfterConfirmation
            expect(confirmation.confirmedAt).not.toBeNull();
            const confirmedAtTime = confirmation.confirmedAt!.getTime();
            expect(confirmedAtTime).toBeGreaterThanOrEqual(timeBeforeConfirmation.getTime());
            expect(confirmedAtTime).toBeLessThanOrEqual(timeAfterConfirmation.getTime());

            // PROPERTY VERIFICATION 4: confirmedAt is close to current time (within 5 seconds)
            const currentTime = new Date();
            const timeDiff = Math.abs(confirmedAtTime - currentTime.getTime());
            expect(timeDiff).toBeLessThan(5000);

            // Small delay to ensure database update completes
            await new Promise(resolve => setTimeout(resolve, 50));

            // PROPERTY VERIFICATION 5: Retrieve notification and verify confirmedAt persists
            const notificationsAfterConfirm = await notificationService.getNotificationsForParent(parentId);
            const notificationAfterConfirm = notificationsAfterConfirm.find(n => n.id === notificationId);
            
            expect(notificationAfterConfirm).toBeDefined();
            expect(notificationAfterConfirm!.confirmedAt).toBeDefined();
            expect(notificationAfterConfirm!.confirmedAt).toBeInstanceOf(Date);
            
            // PROPERTY VERIFICATION 6: The persisted confirmedAt matches the returned confirmedAt
            expect(notificationAfterConfirm!.confirmedAt!.getTime()).toBe(confirmedAtTime);

            // PROPERTY VERIFICATION 7: confirmedAt timestamp is immutable (idempotent confirmation)
            // Confirm again and verify timestamp doesn't change
            const secondConfirmation = await notificationService.confirmReading(notificationId, parentId);
            expect(secondConfirmation.confirmedAt).toBeDefined();
            expect(secondConfirmation.confirmedAt!.getTime()).toBe(confirmedAtTime);

            // PROPERTY VERIFICATION 8: Retrieve again and verify timestamp is still the same
            const notificationsAfterSecondConfirm = await notificationService.getNotificationsForParent(parentId);
            const notificationAfterSecondConfirm = notificationsAfterSecondConfirm.find(n => n.id === notificationId);
            expect(notificationAfterSecondConfirm!.confirmedAt!.getTime()).toBe(confirmedAtTime);

            // PROPERTY VERIFICATION 9: confirmedAt is a valid Date object with all date properties
            const confirmedAt = notificationAfterConfirm!.confirmedAt!;
            expect(confirmedAt.getFullYear()).toBeGreaterThan(2020);
            expect(confirmedAt.getMonth()).toBeGreaterThanOrEqual(0);
            expect(confirmedAt.getMonth()).toBeLessThanOrEqual(11);
            expect(confirmedAt.getDate()).toBeGreaterThanOrEqual(1);
            expect(confirmedAt.getDate()).toBeLessThanOrEqual(31);
            expect(confirmedAt.getHours()).toBeGreaterThanOrEqual(0);
            expect(confirmedAt.getHours()).toBeLessThanOrEqual(23);
            expect(confirmedAt.getMinutes()).toBeGreaterThanOrEqual(0);
            expect(confirmedAt.getMinutes()).toBeLessThanOrEqual(59);
            expect(confirmedAt.getSeconds()).toBeGreaterThanOrEqual(0);
            expect(confirmedAt.getSeconds()).toBeLessThanOrEqual(59);

          } finally {
            // Clean up
            try {
              if (notificationId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              if (studentId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              if (parentId) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 4.3, 4.4**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 10: Maestros pueden consultar estado de confirmaciones
   * 
   * Property: For ANY notification sent by a teacher, the teacher must be able to query
   * which parents have confirmed reading and which have not, including the timestamp of each confirmation.
   */
  test('Property 10: Maestros pueden consultar estado de confirmaciones', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for number of parents (2-5) to test partial confirmations
    const arbitraryParentCount = () => fc.integer({ min: 2, max: 5 });
    // Arbitrary generator for which parents confirm (subset of all parents)
    const arbitraryConfirmingParents = (totalParents: number) => 
      fc.array(fc.integer({ min: 0, max: totalParents - 1 }), { 
        minLength: 0, 
        maxLength: totalParents 
      }).map(indices => [...new Set(indices)]); // Remove duplicates

    await fc.assert(
      fc.asyncProperty(
        arbitraryParentCount(),
        arbitraryNotificationContent(),
        async (parentCount, notificationContent) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
          const studentParentRepo = AppDataSource.getRepository('StudentParent');

          let teacherId: string | null = null;
          const parentIds: string[] = [];
          let studentId: string | null = null;
          let courseId: string | null = null;
          let subjectId: string | null = null;
          let notificationId: string | null = null;

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: 'Teacher Test',
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: 'Test Course',
              grade: '1',
              section: 'A'
            });
            await courseRepo.save(course);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: 'Test Subject',
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: 'Student Test',
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create multiple parents
            for (let i = 0; i < parentCount; i++) {
              const parentId = randomUUID();
              const parent = parentRepo.create({
                id: parentId,
                fullName: `Parent Test ${i}`,
                email: `parent_${Date.now()}_${i}_${Math.random().toString(36).substring(7)}@test.com`,
                username: `parent_${Date.now()}_${i}_${Math.random().toString(36).substring(7)}`,
                passwordHash: passwordHash
              });
              await parentRepo.save(parent);
              parentIds.push(parentId);

              // Associate parent with student
              await studentParentRepo.save({
                studentId: studentId,
                parentId: parentId,
                relationshipType: 'FATHER'
              });
            }

            // Create notification with ALL parents as recipients
            const createdNotification = await notificationService.createNotification({
              teacherId: teacherId,
              subjectId: subjectId,
              studentId: studentId,
              courseId: courseId,
              content: notificationContent,
              parentIds: parentIds
            });

            notificationId = createdNotification.id;

            // Generate which parents will confirm (random subset)
            const confirmingIndices = await fc.sample(
              arbitraryConfirmingParents(parentCount),
              1
            );
            const confirmingParentIndices = confirmingIndices[0];

            // Track confirmation timestamps for verification
            const confirmationTimestamps: Map<string, Date> = new Map();

            // Have some parents confirm reading
            for (const index of confirmingParentIndices) {
              const parentId = parentIds[index];
              const timeBeforeConfirm = new Date();
              
              const confirmation = await notificationService.confirmReading(notificationId, parentId);
              
              const timeAfterConfirm = new Date();

              // Store the confirmation timestamp for later verification
              confirmationTimestamps.set(parentId, confirmation.confirmedAt!);

              // Verify timestamp is within reasonable window
              expect(confirmation.confirmedAt).toBeDefined();
              expect(confirmation.confirmedAt!.getTime()).toBeGreaterThanOrEqual(timeBeforeConfirm.getTime());
              expect(confirmation.confirmedAt!.getTime()).toBeLessThanOrEqual(timeAfterConfirm.getTime());

              // Small delay between confirmations to ensure distinct timestamps
              await new Promise(resolve => setTimeout(resolve, 50));
            }

            // PROPERTY VERIFICATION 1: Teacher can query confirmation status
            const confirmationStatus = await notificationService.getConfirmationStatus(notificationId);

            // PROPERTY VERIFICATION 2: Status includes correct notification ID
            expect(confirmationStatus.notificationId).toBe(notificationId);

            // PROPERTY VERIFICATION 3: Total recipients matches number of parents
            expect(confirmationStatus.totalRecipients).toBe(parentCount);

            // PROPERTY VERIFICATION 4: Confirmed count matches number of parents who confirmed
            expect(confirmationStatus.confirmedCount).toBe(confirmingParentIndices.length);

            // PROPERTY VERIFICATION 5: Confirmations array has entry for each parent
            expect(confirmationStatus.confirmations).toBeDefined();
            expect(confirmationStatus.confirmations.length).toBe(parentCount);

            // PROPERTY VERIFICATION 6: Each parent appears exactly once in confirmations
            const parentIdsInStatus = confirmationStatus.confirmations.map(c => c.parentId);
            expect(parentIdsInStatus.sort()).toEqual([...parentIds].sort());

            // PROPERTY VERIFICATION 7: Confirmed parents have timestamps, unconfirmed have null
            for (const confirmation of confirmationStatus.confirmations) {
              const parentIndex = parentIds.indexOf(confirmation.parentId);
              const shouldBeConfirmed = confirmingParentIndices.includes(parentIndex);

              if (shouldBeConfirmed) {
                // PROPERTY VERIFICATION 7a: Confirmed parent has confirmedAt timestamp
                expect(confirmation.confirmedAt).toBeDefined();
                expect(confirmation.confirmedAt).toBeInstanceOf(Date);
                expect(confirmation.confirmedAt).not.toBeNull();

                // PROPERTY VERIFICATION 7b: Timestamp matches what was recorded during confirmation
                const expectedTimestamp = confirmationTimestamps.get(confirmation.parentId);
                expect(expectedTimestamp).toBeDefined();
                expect(confirmation.confirmedAt!.getTime()).toBe(expectedTimestamp!.getTime());
              } else {
                // PROPERTY VERIFICATION 7c: Unconfirmed parent has null confirmedAt
                expect(confirmation.confirmedAt).toBeNull();
              }
            }

            // PROPERTY VERIFICATION 8: Can distinguish confirmed from unconfirmed parents
            const confirmedParents = confirmationStatus.confirmations.filter(c => c.confirmedAt !== null);
            const unconfirmedParents = confirmationStatus.confirmations.filter(c => c.confirmedAt === null);

            expect(confirmedParents.length).toBe(confirmingParentIndices.length);
            expect(unconfirmedParents.length).toBe(parentCount - confirmingParentIndices.length);

            // PROPERTY VERIFICATION 9: All confirmed parents are in the expected set
            const confirmedParentIds = confirmedParents.map(c => c.parentId);
            const expectedConfirmedParentIds = confirmingParentIndices.map(i => parentIds[i]);
            expect(confirmedParentIds.sort()).toEqual(expectedConfirmedParentIds.sort());

            // PROPERTY VERIFICATION 10: All unconfirmed parents are NOT in the confirmed set
            const unconfirmedParentIds = unconfirmedParents.map(c => c.parentId);
            for (const unconfirmedParentId of unconfirmedParentIds) {
              expect(expectedConfirmedParentIds).not.toContain(unconfirmedParentId);
            }

            // PROPERTY VERIFICATION 11: Confirmation status is consistent with individual parent queries
            for (let i = 0; i < parentCount; i++) {
              const parentId = parentIds[i];
              const parentNotifications = await notificationService.getNotificationsForParent(parentId);
              const parentNotification = parentNotifications.find(n => n.id === notificationId);

              expect(parentNotification).toBeDefined();

              const shouldBeConfirmed = confirmingParentIndices.includes(i);
              const statusConfirmation = confirmationStatus.confirmations.find(c => c.parentId === parentId);

              // Verify consistency between status query and parent query
              if (shouldBeConfirmed) {
                expect(parentNotification!.isRead).toBe(true);
                expect(parentNotification!.confirmedAt).toBeDefined();
                expect(statusConfirmation!.confirmedAt).toBeDefined();
                expect(parentNotification!.confirmedAt!.getTime()).toBe(statusConfirmation!.confirmedAt!.getTime());
              } else {
                expect(parentNotification!.isRead).toBe(false);
                expect(parentNotification!.confirmedAt).toBeFalsy();
                expect(statusConfirmation!.confirmedAt).toBeNull();
              }
            }

            // PROPERTY VERIFICATION 12: Edge case - if no parents confirmed, all should be null
            if (confirmingParentIndices.length === 0) {
              expect(confirmationStatus.confirmedCount).toBe(0);
              for (const confirmation of confirmationStatus.confirmations) {
                expect(confirmation.confirmedAt).toBeNull();
              }
            }

            // PROPERTY VERIFICATION 13: Edge case - if all parents confirmed, none should be null
            if (confirmingParentIndices.length === parentCount) {
              expect(confirmationStatus.confirmedCount).toBe(parentCount);
              for (const confirmation of confirmationStatus.confirmations) {
                expect(confirmation.confirmedAt).not.toBeNull();
                expect(confirmation.confirmedAt).toBeInstanceOf(Date);
              }
            }

          } finally {
            // Clean up
            try {
              if (notificationId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              if (studentId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              for (const parentId of parentIds) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 7.1**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 17: Historial de maestro contiene todas sus notificaciones
   * 
   * Property: For ANY teacher who has sent notifications, when querying their history without filters,
   * the system must return ALL notifications sent by that teacher, without omitting any.
   */
  test('Property 17: Historial de maestro contiene todas sus notificaciones', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for number of notifications (1-10)
    const arbitraryNotificationCount = () => fc.integer({ min: 1, max: 10 });

    await fc.assert(
      fc.asyncProperty(
        arbitraryNotificationCount(),
        async (notificationCount) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
          const studentParentRepo = AppDataSource.getRepository('StudentParent');

          let teacherId: string | null = null;
          let parentId: string | null = null;
          let studentId: string | null = null;
          let courseId: string | null = null;
          let subjectId: string | null = null;
          const notificationIds: string[] = [];
          const expectedContents: string[] = [];

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: 'Teacher Test',
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: 'Test Course',
              grade: '1',
              section: 'A'
            });
            await courseRepo.save(course);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: 'Test Subject',
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: 'Student Test',
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create parent
            parentId = randomUUID();
            const parent = parentRepo.create({
              id: parentId,
              fullName: 'Parent Test',
              email: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await parentRepo.save(parent);

            // Associate parent with student
            await studentParentRepo.save({
              studentId: studentId,
              parentId: parentId,
              relationshipType: 'FATHER'
            });

            // Create multiple notifications from this teacher
            for (let i = 0; i < notificationCount; i++) {
              const content = `Notification ${i} - ${randomUUID().substring(0, 8)} - Important message about student progress.`;
              expectedContents.push(content);

              const createdNotification = await notificationService.createNotification({
                teacherId: teacherId,
                subjectId: subjectId,
                studentId: studentId,
                courseId: courseId,
                content: content,
                parentIds: [parentId]
              });

              notificationIds.push(createdNotification.id);

              // Small delay to ensure distinct timestamps
              await new Promise(resolve => setTimeout(resolve, 50));
            }

            // PROPERTY VERIFICATION: Query teacher's history WITHOUT filters
            const teacherHistory = await notificationService.getNotificationsByTeacher(teacherId);

            // PROPERTY VERIFICATION 1: All notifications are returned
            expect(teacherHistory.length).toBe(notificationCount);

            // PROPERTY VERIFICATION 2: Every created notification ID is present in the history
            const retrievedIds = teacherHistory.map(n => n.id);
            for (const notificationId of notificationIds) {
              expect(retrievedIds).toContain(notificationId);
            }

            // PROPERTY VERIFICATION 3: Every created notification content is present in the history
            const retrievedContents = teacherHistory.map(n => n.content);
            for (const expectedContent of expectedContents) {
              expect(retrievedContents).toContain(expectedContent);
            }

            // PROPERTY VERIFICATION 4: No notifications are duplicated
            const uniqueIds = new Set(retrievedIds);
            expect(uniqueIds.size).toBe(notificationCount);

            // PROPERTY VERIFICATION 5: All notifications belong to this teacher
            for (const notification of teacherHistory) {
              expect(notification.teacherId).toBe(teacherId);
            }

            // PROPERTY VERIFICATION 6: All notifications have complete contextual data
            for (const notification of teacherHistory) {
              expect(notification.id).toBeDefined();
              expect(notification.teacherId).toBe(teacherId);
              expect(notification.teacherName).toBe('Teacher Test');
              expect(notification.subjectId).toBe(subjectId);
              expect(notification.subjectName).toBe('Test Subject');
              expect(notification.studentId).toBe(studentId);
              expect(notification.studentName).toBe('Student Test');
              expect(notification.courseId).toBe(courseId);
              expect(notification.courseName).toBe('Test Course');
              expect(notification.content).toBeDefined();
              expect(notification.sentAt).toBeDefined();
              expect(notification.sentAt).toBeInstanceOf(Date);
            }

            // PROPERTY VERIFICATION 7: Verify completeness - no notification is omitted
            // Create a mapping of expected IDs to verify each one is found
            const foundNotifications = new Map<string, boolean>();
            for (const notificationId of notificationIds) {
              foundNotifications.set(notificationId, false);
            }

            for (const notification of teacherHistory) {
              if (foundNotifications.has(notification.id)) {
                foundNotifications.set(notification.id, true);
              }
            }

            // All notifications must be found
            for (const [, found] of foundNotifications.entries()) {
              expect(found).toBe(true);
            }

            // PROPERTY VERIFICATION 8: Edge case - single notification
            if (notificationCount === 1) {
              expect(teacherHistory.length).toBe(1);
              expect(teacherHistory[0].id).toBe(notificationIds[0]);
              expect(teacherHistory[0].content).toBe(expectedContents[0]);
            }

            // PROPERTY VERIFICATION 9: Edge case - multiple notifications
            if (notificationCount > 1) {
              expect(teacherHistory.length).toBeGreaterThan(1);
              // Verify all are present
              expect(teacherHistory.length).toBe(notificationCount);
            }

          } finally {
            // Clean up
            try {
              for (const notificationId of notificationIds) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              if (studentId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              if (parentId) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 7.3, 8.3**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 18: Filtrado por estudiante retorna solo notificaciones relevantes
   * 
   * Property: For ANY notification history filtered by a specific student, all returned notifications
   * must be associated with that student, and no notifications from other students should appear.
   * This applies to both teacher and parent notification histories.
   */
  test('Property 18: Filtrado por estudiante retorna solo notificaciones relevantes', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for number of students (2-5)
    const arbitraryStudentCount = () => fc.integer({ min: 2, max: 5 });
    // Arbitrary generator for number of notifications per student (1-3)
    const arbitraryNotificationsPerStudent = () => fc.integer({ min: 1, max: 3 });

    await fc.assert(
      fc.asyncProperty(
        arbitraryStudentCount(),
        arbitraryNotificationsPerStudent(),
        async (studentCount, notificationsPerStudent) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentRepo = AppDataSource.getRepository(Student);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
          const studentParentRepo = AppDataSource.getRepository('StudentParent');

          let teacherId: string | null = null;
          let parentId: string | null = null;
          const studentIds: string[] = [];
          let courseId: string | null = null;
          let subjectId: string | null = null;
          const notificationIds: string[] = [];
          const notificationsByStudent = new Map<string, string[]>();

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: 'Teacher Test',
              email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: 'Test Course',
              grade: '1',
              section: 'A'
            });
            await courseRepo.save(course);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: 'Test Subject',
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Associate subject with course
            const subjectCourse = subjectCourseRepo.create({
              subjectId: subjectId,
              courseId: courseId
            });
            await subjectCourseRepo.save(subjectCourse);

            // Create one parent that will be associated with all students
            parentId = randomUUID();
            const parent = parentRepo.create({
              id: parentId,
              fullName: 'Parent Test',
              email: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
              username: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}`,
              passwordHash: passwordHash
            });
            await parentRepo.save(parent);

            // Create multiple students
            for (let i = 0; i < studentCount; i++) {
              const studentId = randomUUID();
              const student = studentRepo.create({
                id: studentId,
                fullName: `Student Test ${i}`,
                courseId: courseId
              });
              await studentRepo.save(student);
              studentIds.push(studentId);

              // Associate parent with this student
              await studentParentRepo.save({
                studentId: studentId,
                parentId: parentId,
                relationshipType: 'FATHER'
              });

              // Create notifications for this student
              const studentNotificationIds: string[] = [];
              for (let j = 0; j < notificationsPerStudent; j++) {
                const createdNotification = await notificationService.createNotification({
                  teacherId: teacherId,
                  subjectId: subjectId,
                  studentId: studentId,
                  courseId: courseId,
                  content: `Notification ${j} for student ${i}: Important information about student progress.`,
                  parentIds: [parentId]
                });

                notificationIds.push(createdNotification.id);
                studentNotificationIds.push(createdNotification.id);

                // Small delay to ensure distinct timestamps
                await new Promise(resolve => setTimeout(resolve, 50));
              }

              notificationsByStudent.set(studentId, studentNotificationIds);
            }

            // PROPERTY VERIFICATION 1: Filter teacher's notifications by each student
            for (const targetStudentId of studentIds) {
              const filteredNotifications = await notificationService.getNotificationsByTeacher(
                teacherId,
                { studentId: targetStudentId }
              );

              // All returned notifications must be for the target student
              expect(filteredNotifications.length).toBeGreaterThan(0);
              for (const notification of filteredNotifications) {
                expect(notification.studentId).toBe(targetStudentId);
              }

              // The number of notifications should match what we created for this student
              const expectedNotificationIds = notificationsByStudent.get(targetStudentId) || [];
              expect(filteredNotifications.length).toBe(expectedNotificationIds.length);

              // All expected notifications should be present
              const returnedNotificationIds = filteredNotifications.map(n => n.id);
              for (const expectedId of expectedNotificationIds) {
                expect(returnedNotificationIds).toContain(expectedId);
              }

              // No notifications from other students should appear
              const otherStudentIds = studentIds.filter(id => id !== targetStudentId);
              for (const notification of filteredNotifications) {
                expect(otherStudentIds).not.toContain(notification.studentId);
              }
            }

            // PROPERTY VERIFICATION 2: Filter parent's notifications by each student
            for (const targetStudentId of studentIds) {
              const filteredNotifications = await notificationService.getNotificationsForParent(
                parentId,
                { studentId: targetStudentId }
              );

              // All returned notifications must be for the target student
              expect(filteredNotifications.length).toBeGreaterThan(0);
              for (const notification of filteredNotifications) {
                expect(notification.studentId).toBe(targetStudentId);
              }

              // The number of notifications should match what we created for this student
              const expectedNotificationIds = notificationsByStudent.get(targetStudentId) || [];
              expect(filteredNotifications.length).toBe(expectedNotificationIds.length);

              // All expected notifications should be present
              const returnedNotificationIds = filteredNotifications.map(n => n.id);
              for (const expectedId of expectedNotificationIds) {
                expect(returnedNotificationIds).toContain(expectedId);
              }

              // No notifications from other students should appear
              const otherStudentIds = studentIds.filter(id => id !== targetStudentId);
              for (const notification of filteredNotifications) {
                expect(otherStudentIds).not.toContain(notification.studentId);
              }
            }

            // PROPERTY VERIFICATION 3: Verify that without filter, all notifications are returned
            const allTeacherNotifications = await notificationService.getNotificationsByTeacher(teacherId);
            expect(allTeacherNotifications.length).toBe(studentCount * notificationsPerStudent);

            const allParentNotifications = await notificationService.getNotificationsForParent(parentId);
            expect(allParentNotifications.length).toBe(studentCount * notificationsPerStudent);

            // PROPERTY VERIFICATION 4: Verify filtering with non-existent student returns empty
            const nonExistentStudentId = randomUUID();
            const emptyTeacherResults = await notificationService.getNotificationsByTeacher(
              teacherId,
              { studentId: nonExistentStudentId }
            );
            expect(emptyTeacherResults.length).toBe(0);

            const emptyParentResults = await notificationService.getNotificationsForParent(
              parentId,
              { studentId: nonExistentStudentId }
            );
            expect(emptyParentResults.length).toBe(0);

            // PROPERTY VERIFICATION 5: Verify that student names in filtered results match
            for (const targetStudentId of studentIds) {
              const filteredNotifications = await notificationService.getNotificationsByTeacher(
                teacherId,
                { studentId: targetStudentId }
              );

              // Get the expected student name
              const student = await studentRepo.findOne({ where: { id: targetStudentId } });
              expect(student).toBeDefined();

              // All notifications should have the correct student name
              for (const notification of filteredNotifications) {
                expect(notification.studentName).toBe(student!.fullName);
              }
            }

          } finally {
            // Clean up
            try {
              for (const notificationId of notificationIds) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('ReadConfirmation')
                  .where('notificationId = :notificationId', { notificationId })
                  .execute();
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('Notification')
                  .where('id = :id', { id: notificationId })
                  .execute();
              }
              for (const studentId of studentIds) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              if (subjectId && courseId) {
                await subjectCourseRepo.delete({ subjectId, courseId });
              }
              for (const studentId of studentIds) {
                await studentRepo.delete(studentId);
              }
              if (parentId) {
                await parentRepo.delete(parentId);
              }
              if (subjectId) {
                await subjectRepo.delete(subjectId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 180000); // 180 second timeout for this test (longer due to multiple students and notifications)

});

/**
 * **Validates: Requirements 7.3, 8.3**
 *
 * Feature: agenda-escolar-padres-maestros, Property 18: Filtrado por estudiante retorna solo notificaciones relevantes
 *
 * Property: For ANY notification history filtered by a specific student, all returned notifications
 * must be associated with that student, and no notifications from other students should appear.
 * This applies to both teacher and parent notification histories.
 */
test('Property 18: Filtrado por estudiante retorna solo notificaciones relevantes', async () => {
  expect(AppDataSource.isInitialized).toBe(true);

  // Arbitrary generator for number of students (2-5)
  const arbitraryStudentCount = () => fc.integer({ min: 2, max: 5 });
  // Arbitrary generator for number of notifications per student (1-3)
  const arbitraryNotificationsPerStudent = () => fc.integer({ min: 1, max: 3 });

  await fc.assert(
    fc.asyncProperty(
      arbitraryStudentCount(),
      arbitraryNotificationsPerStudent(),
      async (studentCount, notificationsPerStudent) => {
        const teacherRepo = AppDataSource.getRepository(Teacher);
        const parentRepo = AppDataSource.getRepository(Parent);
        const studentRepo = AppDataSource.getRepository(Student);
        const courseRepo = AppDataSource.getRepository(Course);
        const subjectRepo = AppDataSource.getRepository(Subject);
        const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
        const studentParentRepo = AppDataSource.getRepository('StudentParent');

        let teacherId: string | null = null;
        let parentId: string | null = null;
        const studentIds: string[] = [];
        let courseId: string | null = null;
        let subjectId: string | null = null;
        const notificationIds: string[] = [];
        const notificationsByStudent = new Map<string, string[]>();

        try {
          // Create teacher
          teacherId = randomUUID();
          const passwordHash = await bcrypt.hash('password123', 10);
          const teacher = teacherRepo.create({
            id: teacherId,
            fullName: 'Teacher Test',
            email: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
            username: `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}`,
            passwordHash: passwordHash
          });
          await teacherRepo.save(teacher);

          // Create course
          courseId = randomUUID();
          const course = courseRepo.create({
            id: courseId,
            name: 'Test Course',
            grade: '1',
            section: 'A'
          });
          await courseRepo.save(course);

          // Create subject
          subjectId = randomUUID();
          const subject = subjectRepo.create({
            id: subjectId,
            name: 'Test Subject',
            teacherId: teacherId
          });
          await subjectRepo.save(subject);

          // Associate subject with course
          const subjectCourse = subjectCourseRepo.create({
            subjectId: subjectId,
            courseId: courseId
          });
          await subjectCourseRepo.save(subjectCourse);

          // Create one parent that will be associated with all students
          parentId = randomUUID();
          const parent = parentRepo.create({
            id: parentId,
            fullName: 'Parent Test',
            email: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}@test.com`,
            username: `parent_${Date.now()}_${Math.random().toString(36).substring(7)}`,
            passwordHash: passwordHash
          });
          await parentRepo.save(parent);

          // Create multiple students
          for (let i = 0; i < studentCount; i++) {
            const studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: `Student Test ${i}`,
              courseId: courseId
            });
            await studentRepo.save(student);
            studentIds.push(studentId);

            // Associate parent with this student
            await studentParentRepo.save({
              studentId: studentId,
              parentId: parentId,
              relationshipType: 'FATHER'
            });

            // Create notifications for this student
            const studentNotificationIds: string[] = [];
            for (let j = 0; j < notificationsPerStudent; j++) {
              const createdNotification = await notificationService.createNotification({
                teacherId: teacherId,
                subjectId: subjectId,
                studentId: studentId,
                courseId: courseId,
                content: `Notification ${j} for student ${i}: ${arbitraryNotificationContent().generate(fc.Random.xoroshiro128plus(Date.now())).value}`,
                parentIds: [parentId]
              });

              notificationIds.push(createdNotification.id);
              studentNotificationIds.push(createdNotification.id);

              // Small delay to ensure distinct timestamps
              await new Promise(resolve => setTimeout(resolve, 50));
            }

            notificationsByStudent.set(studentId, studentNotificationIds);
          }

          // PROPERTY VERIFICATION 1: Filter teacher's notifications by each student
          for (const targetStudentId of studentIds) {
            const filteredNotifications = await notificationService.getNotificationsByTeacher(
              teacherId,
              { studentId: targetStudentId }
            );

            // All returned notifications must be for the target student
            expect(filteredNotifications.length).toBeGreaterThan(0);
            for (const notification of filteredNotifications) {
              expect(notification.studentId).toBe(targetStudentId);
            }

            // The number of notifications should match what we created for this student
            const expectedNotificationIds = notificationsByStudent.get(targetStudentId) || [];
            expect(filteredNotifications.length).toBe(expectedNotificationIds.length);

            // All expected notifications should be present
            const returnedNotificationIds = filteredNotifications.map(n => n.id);
            for (const expectedId of expectedNotificationIds) {
              expect(returnedNotificationIds).toContain(expectedId);
            }

            // No notifications from other students should appear
            const otherStudentIds = studentIds.filter(id => id !== targetStudentId);
            for (const notification of filteredNotifications) {
              expect(otherStudentIds).not.toContain(notification.studentId);
            }
          }

          // PROPERTY VERIFICATION 2: Filter parent's notifications by each student
          for (const targetStudentId of studentIds) {
            const filteredNotifications = await notificationService.getNotificationsForParent(
              parentId,
              { studentId: targetStudentId }
            );

            // All returned notifications must be for the target student
            expect(filteredNotifications.length).toBeGreaterThan(0);
            for (const notification of filteredNotifications) {
              expect(notification.studentId).toBe(targetStudentId);
            }

            // The number of notifications should match what we created for this student
            const expectedNotificationIds = notificationsByStudent.get(targetStudentId) || [];
            expect(filteredNotifications.length).toBe(expectedNotificationIds.length);

            // All expected notifications should be present
            const returnedNotificationIds = filteredNotifications.map(n => n.id);
            for (const expectedId of expectedNotificationIds) {
              expect(returnedNotificationIds).toContain(expectedId);
            }

            // No notifications from other students should appear
            const otherStudentIds = studentIds.filter(id => id !== targetStudentId);
            for (const notification of filteredNotifications) {
              expect(otherStudentIds).not.toContain(notification.studentId);
            }
          }

          // PROPERTY VERIFICATION 3: Verify that without filter, all notifications are returned
          const allTeacherNotifications = await notificationService.getNotificationsByTeacher(teacherId);
          expect(allTeacherNotifications.length).toBe(studentCount * notificationsPerStudent);

          const allParentNotifications = await notificationService.getNotificationsForParent(parentId);
          expect(allParentNotifications.length).toBe(studentCount * notificationsPerStudent);

          // PROPERTY VERIFICATION 4: Verify filtering with non-existent student returns empty
          const nonExistentStudentId = randomUUID();
          const emptyTeacherResults = await notificationService.getNotificationsByTeacher(
            teacherId,
            { studentId: nonExistentStudentId }
          );
          expect(emptyTeacherResults.length).toBe(0);

          const emptyParentResults = await notificationService.getNotificationsForParent(
            parentId,
            { studentId: nonExistentStudentId }
          );
          expect(emptyParentResults.length).toBe(0);

          // PROPERTY VERIFICATION 5: Verify that student names in filtered results match
          for (const targetStudentId of studentIds) {
            const filteredNotifications = await notificationService.getNotificationsByTeacher(
              teacherId,
              { studentId: targetStudentId }
            );

            // Get the expected student name
            const student = await studentRepo.findOne({ where: { id: targetStudentId } });
            expect(student).toBeDefined();

            // All notifications should have the correct student name
            for (const notification of filteredNotifications) {
              expect(notification.studentName).toBe(student!.fullName);
            }
          }

        } finally {
          // Clean up
          try {
            for (const notificationId of notificationIds) {
              await AppDataSource.createQueryBuilder()
                .delete()
                .from('ReadConfirmation')
                .where('notificationId = :notificationId', { notificationId })
                .execute();
              await AppDataSource.createQueryBuilder()
                .delete()
                .from('Notification')
                .where('id = :id', { id: notificationId })
                .execute();
            }
            for (const studentId of studentIds) {
              await AppDataSource.createQueryBuilder()
                .delete()
                .from('StudentParent')
                .where('studentId = :studentId', { studentId })
                .execute();
            }
            if (subjectId && courseId) {
              await subjectCourseRepo.delete({ subjectId, courseId });
            }
            for (const studentId of studentIds) {
              await studentRepo.delete(studentId);
            }
            if (parentId) {
              await parentRepo.delete(parentId);
            }
            if (subjectId) {
              await subjectRepo.delete(subjectId);
            }
            if (courseId) {
              await courseRepo.delete(courseId);
            }
            if (teacherId) {
              await teacherRepo.delete(teacherId);
            }
          } catch (cleanupError) {
            // Ignore cleanup errors
          }
        }
      }
    ),
    { numRuns: 100 }
  );
}, 180000); // 180 second timeout for this test (longer due to multiple students and notifications)

