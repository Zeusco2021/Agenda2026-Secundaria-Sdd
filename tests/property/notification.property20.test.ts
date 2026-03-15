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

// Property-based test for parent notification history completeness
describe('Notification Module - Property 20 Test', () => {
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

  /**
   * **Validates: Requirements 8.1**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 20: Historial de padre contiene todas sus notificaciones
   * 
   * Property: For ANY parent who has received notifications, when querying their history without filters,
   * the system must return ALL notifications received by that parent, without omitting any.
   */
  test('Property 20: Historial de padre contiene todas sus notificaciones', async () => {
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

            // Create multiple notifications for this parent
            for (let i = 0; i < notificationCount; i++) {
              const createdNotification = await notificationService.createNotification({
                teacherId: teacherId,
                subjectId: subjectId,
                studentId: studentId,
                courseId: courseId,
                content: `Notification ${i}: Important information about student progress and academic performance.`,
                parentIds: [parentId]
              });

              notificationIds.push(createdNotification.id);

              // Small delay to ensure distinct timestamps
              await new Promise(resolve => setTimeout(resolve, 50));
            }

            // PROPERTY VERIFICATION 1: Query parent's history without filters
            const parentHistory = await notificationService.getNotificationsForParent(parentId);

            // PROPERTY VERIFICATION 2: The history must contain ALL notifications
            expect(parentHistory.length).toBe(notificationCount);

            // PROPERTY VERIFICATION 3: All created notification IDs must be present in the history
            const returnedNotificationIds = parentHistory.map(n => n.id);
            for (const expectedId of notificationIds) {
              expect(returnedNotificationIds).toContain(expectedId);
            }

            // PROPERTY VERIFICATION 4: No notification should be duplicated
            const uniqueIds = new Set(returnedNotificationIds);
            expect(uniqueIds.size).toBe(notificationCount);

            // PROPERTY VERIFICATION 5: Each notification in the history should have the correct parent association
            for (const notification of parentHistory) {
              // Verify the notification is one we created
              expect(notificationIds).toContain(notification.id);
              
              // Verify contextual data is present
              expect(notification.teacherId).toBe(teacherId);
              expect(notification.subjectId).toBe(subjectId);
              expect(notification.studentId).toBe(studentId);
              expect(notification.courseId).toBe(courseId);
              expect(notification.content).toBeDefined();
              expect(notification.sentAt).toBeDefined();
              expect(notification.sentAt).toBeInstanceOf(Date);
            }

            // PROPERTY VERIFICATION 6: Verify completeness by checking each individual notification
            for (let i = 0; i < notificationIds.length; i++) {
              const notificationId = notificationIds[i];
              const foundNotification = parentHistory.find(n => n.id === notificationId);
              
              expect(foundNotification).toBeDefined();
              expect(foundNotification?.content).toContain(`Notification ${i}:`);
            }

            // PROPERTY VERIFICATION 7: Verify no extra notifications are included
            // (all notifications in history should be in our created list)
            for (const notification of parentHistory) {
              expect(notificationIds).toContain(notification.id);
            }

            // PROPERTY VERIFICATION 8: Verify history is ordered by date (descending)
            for (let i = 0; i < parentHistory.length - 1; i++) {
              const currentDate = parentHistory[i].sentAt.getTime();
              const nextDate = parentHistory[i + 1].sentAt.getTime();
              expect(currentDate).toBeGreaterThanOrEqual(nextDate);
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
  }, 180000); // 180 second timeout for this test (longer due to multiple notifications)

});
