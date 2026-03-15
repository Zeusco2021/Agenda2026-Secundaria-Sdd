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

// Property-based test for notification filtering by student
describe('Notification Module - Property 18 Test', () => {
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
                  content: `Notification ${j} for student ${i}: Important information about student progress and academic performance.`,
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
