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

// Property-based test for notification filtering by subject
describe('Notification Module - Property 19 Test', () => {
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
   * **Validates: Requirements 7.4**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 19: Filtrado por materia retorna solo notificaciones relevantes
   * 
   * Property: For ANY notification history filtered by a specific subject, all returned notifications
   * must be associated with that subject, and no notifications from other subjects should appear.
   */
  test('Property 19: Filtrado por materia retorna solo notificaciones relevantes', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for number of subjects (2-5)
    const arbitrarySubjectCount = () => fc.integer({ min: 2, max: 5 });
    // Arbitrary generator for number of notifications per subject (1-3)
    const arbitraryNotificationsPerSubject = () => fc.integer({ min: 1, max: 3 });

    await fc.assert(
      fc.asyncProperty(
        arbitrarySubjectCount(),
        arbitraryNotificationsPerSubject(),
        async (subjectCount, notificationsPerSubject) => {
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
          const subjectIds: string[] = [];
          const notificationIds: string[] = [];
          const notificationsBySubject = new Map<string, string[]>();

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

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: 'Student Test',
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create one parent that will receive all notifications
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

            // Create multiple subjects
            for (let i = 0; i < subjectCount; i++) {
              const subjectId = randomUUID();
              const subject = subjectRepo.create({
                id: subjectId,
                name: `Subject Test ${i}`,
                teacherId: teacherId
              });
              await subjectRepo.save(subject);
              subjectIds.push(subjectId);

              // Associate subject with course
              const subjectCourse = subjectCourseRepo.create({
                subjectId: subjectId,
                courseId: courseId
              });
              await subjectCourseRepo.save(subjectCourse);

              // Create notifications for this subject
              const subjectNotificationIds: string[] = [];
              for (let j = 0; j < notificationsPerSubject; j++) {
                const createdNotification = await notificationService.createNotification({
                  teacherId: teacherId,
                  subjectId: subjectId,
                  studentId: studentId,
                  courseId: courseId,
                  content: `Notification ${j} for subject ${i}: Important information about student progress and academic performance.`,
                  parentIds: [parentId]
                });

                notificationIds.push(createdNotification.id);
                subjectNotificationIds.push(createdNotification.id);

                // Small delay to ensure distinct timestamps
                await new Promise(resolve => setTimeout(resolve, 50));
              }

              notificationsBySubject.set(subjectId, subjectNotificationIds);
            }

            // PROPERTY VERIFICATION 1: Filter teacher's notifications by each subject
            for (const targetSubjectId of subjectIds) {
              const filteredNotifications = await notificationService.getNotificationsByTeacher(
                teacherId,
                { subjectId: targetSubjectId }
              );

              // All returned notifications must be for the target subject
              expect(filteredNotifications.length).toBeGreaterThan(0);
              for (const notification of filteredNotifications) {
                expect(notification.subjectId).toBe(targetSubjectId);
              }

              // The number of notifications should match what we created for this subject
              const expectedNotificationIds = notificationsBySubject.get(targetSubjectId) || [];
              expect(filteredNotifications.length).toBe(expectedNotificationIds.length);

              // All expected notifications should be present
              const returnedNotificationIds = filteredNotifications.map(n => n.id);
              for (const expectedId of expectedNotificationIds) {
                expect(returnedNotificationIds).toContain(expectedId);
              }

              // No notifications from other subjects should appear
              const otherSubjectIds = subjectIds.filter(id => id !== targetSubjectId);
              for (const notification of filteredNotifications) {
                expect(otherSubjectIds).not.toContain(notification.subjectId);
              }
            }

            // PROPERTY VERIFICATION 2: Verify that without filter, all notifications are returned
            const allTeacherNotifications = await notificationService.getNotificationsByTeacher(teacherId);
            expect(allTeacherNotifications.length).toBe(subjectCount * notificationsPerSubject);

            // PROPERTY VERIFICATION 3: Verify filtering with non-existent subject returns empty
            const nonExistentSubjectId = randomUUID();
            const emptyResults = await notificationService.getNotificationsByTeacher(
              teacherId,
              { subjectId: nonExistentSubjectId }
            );
            expect(emptyResults.length).toBe(0);

            // PROPERTY VERIFICATION 4: Verify that subject names in filtered results match
            for (const targetSubjectId of subjectIds) {
              const filteredNotifications = await notificationService.getNotificationsByTeacher(
                teacherId,
                { subjectId: targetSubjectId }
              );

              // Get the expected subject name
              const subject = await subjectRepo.findOne({ where: { id: targetSubjectId } });
              expect(subject).toBeDefined();

              // All notifications should have the correct subject name
              for (const notification of filteredNotifications) {
                expect(notification.subjectName).toBe(subject!.name);
              }
            }

            // PROPERTY VERIFICATION 5: Verify each subject has distinct notifications
            const allSubjectNotificationIds = new Set<string>();
            for (const subjectId of subjectIds) {
              const subjectNotificationIds = notificationsBySubject.get(subjectId) || [];
              for (const notificationId of subjectNotificationIds) {
                // Each notification should be unique across all subjects
                expect(allSubjectNotificationIds.has(notificationId)).toBe(false);
                allSubjectNotificationIds.add(notificationId);
              }
            }

            // PROPERTY VERIFICATION 6: Verify filtering preserves notification order (by date descending)
            for (const targetSubjectId of subjectIds) {
              const filteredNotifications = await notificationService.getNotificationsByTeacher(
                teacherId,
                { subjectId: targetSubjectId }
              );

              // Verify notifications are ordered by date descending (most recent first)
              for (let i = 0; i < filteredNotifications.length - 1; i++) {
                const currentDate = filteredNotifications[i].sentAt.getTime();
                const nextDate = filteredNotifications[i + 1].sentAt.getTime();
                expect(currentDate).toBeGreaterThanOrEqual(nextDate);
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
              if (studentId) {
                await AppDataSource.createQueryBuilder()
                  .delete()
                  .from('StudentParent')
                  .where('studentId = :studentId', { studentId })
                  .execute();
              }
              for (const subjectId of subjectIds) {
                if (courseId) {
                  await subjectCourseRepo.delete({ subjectId, courseId });
                }
              }
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              if (parentId) {
                await parentRepo.delete(parentId);
              }
              for (const subjectId of subjectIds) {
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
  }, 180000); // 180 second timeout for this test (longer due to multiple subjects and notifications)

});
