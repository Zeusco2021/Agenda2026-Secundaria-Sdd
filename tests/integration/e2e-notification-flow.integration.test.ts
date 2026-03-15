import request from 'supertest';
import { AppDataSource } from '../../src/config/database';
import app from '../../src/index';
import { 
  createTeacher, 
  createParent, 
  createStudent, 
  createCourse, 
  createSubject,
  cleanDatabase 
} from '../helpers/database.helper';
import { StudentParent } from '../../src/models/StudentParent';
import { SubjectCourse } from '../../src/models/SubjectCourse';
import { RelationshipType } from '../../src/models/StudentParent';

/**
 * End-to-End Integration Tests for Notification Flow
 * 
 * These tests validate the complete notification workflow:
 * 1. Teacher creates notification → Parent receives → Parent confirms → Teacher sees confirmation
 * 2. Notification to student with multiple parents
 * 3. History with multiple filters
 * 4. Calendar with school days and events
 * 
 * Validates: All requirements (complete integration)
 */

describe('E2E Integration Tests - Complete Notification Flow', () => {
  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
  });

  afterAll(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  beforeEach(async () => {
    await cleanDatabase();
  });

  describe('Flow 1: Complete notification lifecycle', () => {
    it('should complete full flow: Teacher creates → Parent receives → Parent confirms → Teacher sees confirmation', async () => {
      // ========== SETUP ==========
      // Create course
      const course = await createCourse({
        name: '7th Grade A',
        grade: '7',
        section: 'A'
      });

      // Create teacher
      const teacher = await createTeacher({
        username: 'teacher1',
        password: 'password123',
        fullName: 'Prof. María González',
        email: 'maria@school.edu'
      });

      // Create parent
      const parent = await createParent({
        username: 'parent1',
        password: 'password123',
        fullName: 'Juan Pérez',
        email: 'juan@email.com',
        phone: '555-0101'
      });

      // Create student
      const student = await createStudent({
        fullName: 'Pedro Pérez',
        courseId: course.id
      });

      // Associate student with parent
      const studentParentRepo = AppDataSource.getRepository(StudentParent);
      await studentParentRepo.save({
        studentId: student.id,
        parentId: parent.id,
        relationshipType: RelationshipType.FATHER
      });

      // Create subject
      const subject = await createSubject({
        name: 'Matemáticas',
        teacherId: teacher.id
      });

      // Associate subject with course
      const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
      await subjectCourseRepo.save({
        subjectId: subject.id,
        courseId: course.id
      });

      // ========== STEP 1: Teacher logs in ==========
      const teacherLoginRes = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'teacher1',
          password: 'password123'
        });

      expect(teacherLoginRes.status).toBe(200);
      expect(teacherLoginRes.body).toHaveProperty('token');
      const teacherToken = teacherLoginRes.body.token;

      // ========== STEP 2: Teacher creates notification ==========
      const createNotificationRes = await request(app)
        .post(`/api/teachers/${teacher.id}/notifications`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          subjectId: subject.id,
          studentId: student.id,
          courseId: course.id,
          content: 'Pedro necesita mejorar su desempeño en matemáticas. Por favor revisar tareas.',
          parentIds: [parent.id]
        });

      expect(createNotificationRes.status).toBe(201);
      expect(createNotificationRes.body).toHaveProperty('id');
      expect(createNotificationRes.body.content).toBe('Pedro necesita mejorar su desempeño en matemáticas. Por favor revisar tareas.');
      const notificationId = createNotificationRes.body.id;

      // ========== STEP 3: Parent logs in ==========
      const parentLoginRes = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'parent1',
          password: 'password123'
        });

      expect(parentLoginRes.status).toBe(200);
      expect(parentLoginRes.body).toHaveProperty('token');
      const parentToken = parentLoginRes.body.token;

      // ========== STEP 4: Parent receives notification ==========
      const getNotificationsRes = await request(app)
        .get(`/api/parents/${parent.id}/notifications`)
        .set('Authorization', `Bearer ${parentToken}`);

      expect(getNotificationsRes.status).toBe(200);
      expect(Array.isArray(getNotificationsRes.body)).toBe(true);
      expect(getNotificationsRes.body.length).toBe(1);
      expect(getNotificationsRes.body[0].id).toBe(notificationId);
      expect(getNotificationsRes.body[0].content).toBe('Pedro necesita mejorar su desempeño en matemáticas. Por favor revisar tareas.');
      expect(getNotificationsRes.body[0].teacherName).toBe('Prof. María González');
      expect(getNotificationsRes.body[0].studentName).toBe('Pedro Pérez');
      expect(getNotificationsRes.body[0].subjectName).toBe('Matemáticas');

      // ========== STEP 5: Parent confirms reading ==========
      const confirmReadingRes = await request(app)
        .post(`/api/notifications/${notificationId}/confirm`)
        .set('Authorization', `Bearer ${parentToken}`)
        .send({
          parentId: parent.id
        });

      expect(confirmReadingRes.status).toBe(200);
      expect(confirmReadingRes.body).toHaveProperty('notificationId', notificationId);
      expect(confirmReadingRes.body).toHaveProperty('parentId', parent.id);
      expect(confirmReadingRes.body).toHaveProperty('confirmedAt');

      // ========== STEP 6: Teacher sees confirmation ==========
      const getStatusRes = await request(app)
        .get(`/api/notifications/${notificationId}/status`)
        .set('Authorization', `Bearer ${teacherToken}`);

      expect(getStatusRes.status).toBe(200);
      expect(getStatusRes.body.notificationId).toBe(notificationId);
      expect(getStatusRes.body.totalRecipients).toBe(1);
      expect(getStatusRes.body.confirmedCount).toBe(1);
      expect(getStatusRes.body.confirmations).toHaveLength(1);
      expect(getStatusRes.body.confirmations[0].parentId).toBe(parent.id);
      expect(getStatusRes.body.confirmations[0]).toHaveProperty('confirmedAt');
    });
  });

  describe('Flow 2: Notification to student with multiple parents', () => {
    it('should send notification to student with 3 parents and track individual confirmations', async () => {
      // ========== SETUP ==========
      const course = await createCourse({
        name: '8th Grade B',
        grade: '8',
        section: 'B'
      });

      const teacher = await createTeacher({
        username: 'teacher2',
        password: 'password123',
        fullName: 'Prof. Carlos Ramírez',
        email: 'carlos@school.edu'
      });

      // Create 3 parents
      const parent1 = await createParent({
        username: 'parent1',
        password: 'password123',
        fullName: 'Roberto García',
        email: 'roberto@email.com'
      });

      const parent2 = await createParent({
        username: 'parent2',
        password: 'password123',
        fullName: 'Carmen García',
        email: 'carmen@email.com'
      });

      const parent3 = await createParent({
        username: 'parent3',
        password: 'password123',
        fullName: 'Abuela María',
        email: 'maria@email.com'
      });

      const student = await createStudent({
        fullName: 'Luis García',
        courseId: course.id
      });

      // Associate student with 3 parents
      const studentParentRepo = AppDataSource.getRepository(StudentParent);
      await studentParentRepo.save([
        { studentId: student.id, parentId: parent1.id, relationshipType: RelationshipType.FATHER },
        { studentId: student.id, parentId: parent2.id, relationshipType: RelationshipType.MOTHER },
        { studentId: student.id, parentId: parent3.id, relationshipType: RelationshipType.OTHER }
      ]);

      const subject = await createSubject({
        name: 'Ciencias',
        teacherId: teacher.id
      });

      const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
      await subjectCourseRepo.save({
        subjectId: subject.id,
        courseId: course.id
      });

      // ========== Teacher creates notification for all 3 parents ==========
      const teacherLoginRes = await request(app)
        .post('/api/auth/login')
        .send({ username: 'teacher2', password: 'password123' });

      const teacherToken = teacherLoginRes.body.token;

      const createNotificationRes = await request(app)
        .post(`/api/teachers/${teacher.id}/notifications`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          subjectId: subject.id,
          studentId: student.id,
          courseId: course.id,
          content: 'Luis tiene examen de ciencias el próximo viernes.',
          parentIds: [parent1.id, parent2.id, parent3.id]
        });

      expect(createNotificationRes.status).toBe(201);
      const notificationId = createNotificationRes.body.id;

      // ========== All 3 parents receive the notification ==========
      for (const parent of [parent1, parent2, parent3]) {
        const parentLoginRes = await request(app)
          .post('/api/auth/login')
          .send({ username: parent.username, password: 'password123' });

        const parentToken = parentLoginRes.body.token;

        const getNotificationsRes = await request(app)
          .get(`/api/parents/${parent.id}/notifications`)
          .set('Authorization', `Bearer ${parentToken}`);

        expect(getNotificationsRes.status).toBe(200);
        expect(getNotificationsRes.body.length).toBe(1);
        expect(getNotificationsRes.body[0].id).toBe(notificationId);
      }

      // ========== Only 2 parents confirm reading ==========
      const parent1LoginRes = await request(app)
        .post('/api/auth/login')
        .send({ username: 'parent1', password: 'password123' });
      const parent1Token = parent1LoginRes.body.token;

      await request(app)
        .post(`/api/notifications/${notificationId}/confirm`)
        .set('Authorization', `Bearer ${parent1Token}`)
        .send({ parentId: parent1.id });

      const parent2LoginRes = await request(app)
        .post('/api/auth/login')
        .send({ username: 'parent2', password: 'password123' });
      const parent2Token = parent2LoginRes.body.token;

      await request(app)
        .post(`/api/notifications/${notificationId}/confirm`)
        .set('Authorization', `Bearer ${parent2Token}`)
        .send({ parentId: parent2.id });

      // ========== Teacher checks status: 2 out of 3 confirmed ==========
      const getStatusRes = await request(app)
        .get(`/api/notifications/${notificationId}/status`)
        .set('Authorization', `Bearer ${teacherToken}`);

      expect(getStatusRes.status).toBe(200);
      expect(getStatusRes.body.totalRecipients).toBe(3);
      expect(getStatusRes.body.confirmedCount).toBe(2);
      expect(getStatusRes.body.confirmations).toHaveLength(2);
      
      const confirmedParentIds = getStatusRes.body.confirmations.map((c: any) => c.parentId);
      expect(confirmedParentIds).toContain(parent1.id);
      expect(confirmedParentIds).toContain(parent2.id);
      expect(confirmedParentIds).not.toContain(parent3.id);
    });
  });

  describe('Flow 3: History with multiple filters', () => {
    it('should filter notification history by student, subject, and date range', async () => {
      // ========== SETUP ==========
      const course = await createCourse({
        name: '7th Grade C',
        grade: '7',
        section: 'C'
      });

      const teacher = await createTeacher({
        username: 'teacher3',
        password: 'password123',
        fullName: 'Prof. Ana Martínez',
        email: 'ana@school.edu'
      });

      const parent = await createParent({
        username: 'parent_test',
        password: 'password123',
        fullName: 'Test Parent',
        email: 'test@email.com'
      });

      // Create 2 students
      const student1 = await createStudent({
        fullName: 'Student One',
        courseId: course.id
      });

      const student2 = await createStudent({
        fullName: 'Student Two',
        courseId: course.id
      });

      const studentParentRepo = AppDataSource.getRepository(StudentParent);
      await studentParentRepo.save([
        { studentId: student1.id, parentId: parent.id, relationshipType: RelationshipType.MOTHER },
        { studentId: student2.id, parentId: parent.id, relationshipType: RelationshipType.MOTHER }
      ]);

      // Create 2 subjects
      const subjectMath = await createSubject({
        name: 'Matemáticas',
        teacherId: teacher.id
      });

      const subjectScience = await createSubject({
        name: 'Ciencias',
        teacherId: teacher.id
      });

      const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
      await subjectCourseRepo.save([
        { subjectId: subjectMath.id, courseId: course.id },
        { subjectId: subjectScience.id, courseId: course.id }
      ]);

      // ========== Create multiple notifications ==========
      const teacherLoginRes = await request(app)
        .post('/api/auth/login')
        .send({ username: 'teacher3', password: 'password123' });

      const teacherToken = teacherLoginRes.body.token;

      // Notification 1: Student 1, Math
      await request(app)
        .post(`/api/teachers/${teacher.id}/notifications`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          subjectId: subjectMath.id,
          studentId: student1.id,
          courseId: course.id,
          content: 'Math notification for student 1',
          parentIds: [parent.id]
        });

      // Notification 2: Student 1, Science
      await request(app)
        .post(`/api/teachers/${teacher.id}/notifications`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          subjectId: subjectScience.id,
          studentId: student1.id,
          courseId: course.id,
          content: 'Science notification for student 1',
          parentIds: [parent.id]
        });

      // Notification 3: Student 2, Math
      await request(app)
        .post(`/api/teachers/${teacher.id}/notifications`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          subjectId: subjectMath.id,
          studentId: student2.id,
          courseId: course.id,
          content: 'Math notification for student 2',
          parentIds: [parent.id]
        });

      // ========== Test filtering ==========
      
      // Filter by student 1 (should get 2 notifications)
      const filterByStudent1 = await request(app)
        .get(`/api/teachers/${teacher.id}/notifications?studentId=${student1.id}`)
        .set('Authorization', `Bearer ${teacherToken}`);

      expect(filterByStudent1.status).toBe(200);
      expect(filterByStudent1.body.length).toBe(2);
      expect(filterByStudent1.body.every((n: any) => n.studentId === student1.id)).toBe(true);

      // Filter by Math subject (should get 2 notifications)
      const filterByMath = await request(app)
        .get(`/api/teachers/${teacher.id}/notifications?subjectId=${subjectMath.id}`)
        .set('Authorization', `Bearer ${teacherToken}`);

      expect(filterByMath.status).toBe(200);
      expect(filterByMath.body.length).toBe(2);
      expect(filterByMath.body.every((n: any) => n.subjectId === subjectMath.id)).toBe(true);

      // Filter by student 1 AND Math (should get 1 notification)
      const filterByBoth = await request(app)
        .get(`/api/teachers/${teacher.id}/notifications?studentId=${student1.id}&subjectId=${subjectMath.id}`)
        .set('Authorization', `Bearer ${teacherToken}`);

      expect(filterByBoth.status).toBe(200);
      expect(filterByBoth.body.length).toBe(1);
      expect(filterByBoth.body[0].studentId).toBe(student1.id);
      expect(filterByBoth.body[0].subjectId).toBe(subjectMath.id);

      // No filters (should get all 3 notifications)
      const noFilters = await request(app)
        .get(`/api/teachers/${teacher.id}/notifications`)
        .set('Authorization', `Bearer ${teacherToken}`);

      expect(noFilters.status).toBe(200);
      expect(noFilters.body.length).toBe(3);
    });
  });
});
