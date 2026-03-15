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

// Property-based test for notification filtering by date range
describe('Notification Module - Property 21 Test', () => {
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
   * **Validates: Requirements 8.4**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 21: Filtrado por rango de fechas retorna solo notificaciones en el rango
   * 
   * Property: For ANY notification history filtered by a date range (startDate, endDate), all returned notifications
   * must have sentAt date within the specified range (inclusive), and no notifications outside the range should appear.
   */
  test('Property 21: Filtrado por rango de fechas retorna solo notificaciones en el rango', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for number of notifications (5-15)
    const arbitraryNotificationCount = () => fc.integer({ min: 5, max: 15 });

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
          const notificationDates: Date[] = [];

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

            // Create notifications with different timestamps spread over a time range
            // We'll create notifications over a 30-day period
            const baseDate = new Date('2024-01-15T10:00:00Z');
            const daySpread = 30;

            for (let i = 0; i < notificationCount; i++) {
              // Spread notifications across the time range
              const daysOffset = Math.floor((i / notificationCount) * daySpread);
              const notificationDate = new Date(baseDate);
              notificationDate.setDate(notificationDate.getDate() + daysOffset);
              notificationDate.setHours(10 + (i % 12)); // Vary hours too
              
              const createdNotification = await notificationService.createNotification({
                teacherId: teacherId,
                subjectId: subjectId,
                studentId: studentId,
                courseId: courseId,
                content: `Notification ${i}: Important information sent on ${notificationDate.toISOString()}.`,
                parentIds: [parentId]
              });

              notificationIds.push(createdNotification.id);
              notificationDates.push(notificationDate);

              // Update the notification's sentAt to our specific date
              await AppDataSource.createQueryBuilder()
                .update('Notification')
                .set({ sentAt: notificationDate })
                .where('id = :id', { id: createdNotification.id })
                .execute();

              // Small delay to ensure database consistency
              await new Promise(resolve => setTimeout(resolve, 10));
            }

            // Sort dates to find min and max
            const sortedDates = [...notificationDates].sort((a, b) => a.getTime() - b.getTime());
            const minDate = sortedDates[0];
            const maxDate = sortedDates[sortedDates.length - 1];

            // PROPERTY VERIFICATION 1: Filter with a range that includes all notifications
            const allInRangeNotifications = await notificationService.getNotificationsForParent(
              parentId,
              { 
                startDate: new Date(minDate.getTime() - 1000), // 1 second before
                endDate: new Date(maxDate.getTime() + 1000)    // 1 second after
              }
            );

            expect(allInRangeNotifications.length).toBe(notificationCount);

            // PROPERTY VERIFICATION 2: Filter with a range that includes middle notifications
            // Select a range from 25% to 75% of the time span
            const timeSpan = maxDate.getTime() - minDate.getTime();
            const rangeStart = new Date(minDate.getTime() + timeSpan * 0.25);
            const rangeEnd = new Date(minDate.getTime() + timeSpan * 0.75);

            const middleRangeNotifications = await notificationService.getNotificationsForParent(
              parentId,
              { 
                startDate: rangeStart,
                endDate: rangeEnd
              }
            );

            // All returned notifications must be within the range (inclusive)
            for (const notification of middleRangeNotifications) {
              const sentAt = notification.sentAt.getTime();
              expect(sentAt).toBeGreaterThanOrEqual(rangeStart.getTime());
              expect(sentAt).toBeLessThanOrEqual(rangeEnd.getTime());
            }

            // Count how many notifications should be in this range
            const expectedInRange = notificationDates.filter(date => {
              const time = date.getTime();
              return time >= rangeStart.getTime() && time <= rangeEnd.getTime();
            });

            expect(middleRangeNotifications.length).toBe(expectedInRange.length);

            // PROPERTY VERIFICATION 3: Verify no notifications outside the range appear
            const returnedIds = new Set(middleRangeNotifications.map(n => n.id));
            for (let i = 0; i < notificationCount; i++) {
              const notificationId = notificationIds[i];
              const notificationDate = notificationDates[i];
              const isInRange = notificationDate.getTime() >= rangeStart.getTime() && 
                               notificationDate.getTime() <= rangeEnd.getTime();

              if (isInRange) {
                expect(returnedIds.has(notificationId)).toBe(true);
              } else {
                expect(returnedIds.has(notificationId)).toBe(false);
              }
            }

            // PROPERTY VERIFICATION 4: Filter with only startDate (no endDate)
            const startOnlyNotifications = await notificationService.getNotificationsForParent(
              parentId,
              { startDate: rangeStart }
            );

            for (const notification of startOnlyNotifications) {
              expect(notification.sentAt.getTime()).toBeGreaterThanOrEqual(rangeStart.getTime());
            }

            const expectedFromStart = notificationDates.filter(date => 
              date.getTime() >= rangeStart.getTime()
            );
            expect(startOnlyNotifications.length).toBe(expectedFromStart.length);

            // PROPERTY VERIFICATION 5: Filter with only endDate (no startDate)
            const endOnlyNotifications = await notificationService.getNotificationsForParent(
              parentId,
              { endDate: rangeEnd }
            );

            for (const notification of endOnlyNotifications) {
              expect(notification.sentAt.getTime()).toBeLessThanOrEqual(rangeEnd.getTime());
            }

            const expectedUntilEnd = notificationDates.filter(date => 
              date.getTime() <= rangeEnd.getTime()
            );
            expect(endOnlyNotifications.length).toBe(expectedUntilEnd.length);

            // PROPERTY VERIFICATION 6: Filter with a range that excludes all notifications
            const beforeAllDate = new Date(minDate.getTime() - 86400000); // 1 day before
            const beforeAllEndDate = new Date(minDate.getTime() - 3600000); // 1 hour before

            const emptyRangeNotifications = await notificationService.getNotificationsForParent(
              parentId,
              { 
                startDate: beforeAllDate,
                endDate: beforeAllEndDate
              }
            );

            expect(emptyRangeNotifications.length).toBe(0);

            // PROPERTY VERIFICATION 7: Verify boundary inclusiveness (exact match on boundaries)
            // Find a notification date and use it as both start and end
            if (notificationDates.length > 0) {
              const exactDate = notificationDates[Math.floor(notificationDates.length / 2)];
              
              const exactMatchNotifications = await notificationService.getNotificationsForParent(
                parentId,
                { 
                  startDate: exactDate,
                  endDate: exactDate
                }
              );

              // Should include at least the notification with this exact timestamp
              // (might include more if multiple notifications have the same timestamp)
              expect(exactMatchNotifications.length).toBeGreaterThanOrEqual(1);
              
              for (const notification of exactMatchNotifications) {
                expect(notification.sentAt.getTime()).toBe(exactDate.getTime());
              }
            }

            // PROPERTY VERIFICATION 8: Verify filtering preserves notification order (by date descending)
            for (let i = 0; i < middleRangeNotifications.length - 1; i++) {
              const currentDate = middleRangeNotifications[i].sentAt.getTime();
              const nextDate = middleRangeNotifications[i + 1].sentAt.getTime();
              expect(currentDate).toBeGreaterThanOrEqual(nextDate);
            }

            // PROPERTY VERIFICATION 9: Verify all notifications in range have complete contextual data
            for (const notification of middleRangeNotifications) {
              expect(notification.teacherId).toBe(teacherId);
              expect(notification.subjectId).toBe(subjectId);
              expect(notification.studentId).toBe(studentId);
              expect(notification.courseId).toBe(courseId);
              expect(notification.content).toBeDefined();
              expect(notification.sentAt).toBeDefined();
              expect(notification.sentAt).toBeInstanceOf(Date);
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
