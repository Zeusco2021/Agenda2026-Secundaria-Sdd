import request from 'supertest';
import { AppDataSource } from '../../src/config/database';
import app from '../../src/index';
import { createTeacher, cleanDatabase } from '../helpers/database.helper';
import { SchoolDay } from '../../src/models/SchoolDay';
import { SchoolDayEvent } from '../../src/models/SchoolDayEvent';
import { randomUUID } from 'crypto';

/**
 * End-to-End Integration Tests for Calendar Flow
 * 
 * These tests validate the complete calendar workflow:
 * - Mark school days
 * - Add events to school days
 * - Query monthly calendar
 * - Query specific day with events
 * 
 * Validates: Requirement 5 (Calendar functionality)
 */

describe('E2E Integration Tests - Calendar Flow', () => {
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

  describe('Flow 4: Calendar with school days and events', () => {
    it('should complete full calendar flow: Mark days → Add events → Query month → Query specific day', async () => {
      // ========== SETUP: Create and authenticate user ==========
      await createTeacher({
        username: 'teacher_cal',
        password: 'password123',
        fullName: 'Calendar Teacher',
        email: 'calendar@school.edu'
      });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'teacher_cal',
          password: 'password123'
        });

      expect(loginRes.status).toBe(200);
      const token = loginRes.body.token;

      // ========== STEP 1: Mark multiple days as school days ==========
      const year = 2024;
      const month = 3; // March
      
      // Mark 5 school days in March 2024
      const schoolDayDates = [
        '2024-03-04', // Monday
        '2024-03-05', // Tuesday
        '2024-03-06', // Wednesday
        '2024-03-11', // Monday
        '2024-03-15'  // Friday
      ];

      for (const date of schoolDayDates) {
        const markDayRes = await request(app)
          .post('/api/calendar/school-days')
          .set('Authorization', `Bearer ${token}`)
          .send({ date });

        expect(markDayRes.status).toBe(201);
        expect(markDayRes.body).toHaveProperty('id');
        expect(markDayRes.body).toHaveProperty('date');
      }

      // ========== STEP 2: Add events to specific school days ==========
      const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
      const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);

      // Get the school days we just created
      const schoolDays = await schoolDayRepo.find();
      expect(schoolDays.length).toBe(5);

      // Add event to first school day
      await schoolDayEventRepo.save(schoolDayEventRepo.create({
        id: randomUUID(),
        schoolDay: schoolDays[0],
        title: 'Inicio de Semana',
        description: 'Reunión de inicio de semana'
      }));

      // Add multiple events to third school day
      await schoolDayEventRepo.save([
        schoolDayEventRepo.create({
          id: randomUUID(),
          schoolDay: schoolDays[2],
          title: 'Examen de Matemáticas',
          description: 'Examen del primer trimestre'
        }),
        schoolDayEventRepo.create({
          id: randomUUID(),
          schoolDay: schoolDays[2],
          title: 'Reunión de Padres',
          description: 'Reunión general de padres'
        })
      ]);

      // ========== STEP 3: Query monthly calendar ==========
      const getCalendarRes = await request(app)
        .get(`/api/calendar/${year}/${month}`)
        .set('Authorization', `Bearer ${token}`);

      expect(getCalendarRes.status).toBe(200);
      expect(getCalendarRes.body).toHaveProperty('year', year);
      expect(getCalendarRes.body).toHaveProperty('month', month);
      expect(getCalendarRes.body).toHaveProperty('days');
      expect(Array.isArray(getCalendarRes.body.days)).toBe(true);

      // March 2024 has 31 days
      expect(getCalendarRes.body.days.length).toBe(31);

      // Count school days in the calendar
      const schoolDaysInCalendar = getCalendarRes.body.days.filter((d: any) => d.isSchoolDay);
      expect(schoolDaysInCalendar.length).toBe(5);

      // Verify specific dates are marked as school days
      const day4 = getCalendarRes.body.days.find((d: any) => d.date.startsWith('2024-03-04'));
      expect(day4.isSchoolDay).toBe(true);

      const day5 = getCalendarRes.body.days.find((d: any) => d.date.startsWith('2024-03-05'));
      expect(day5.isSchoolDay).toBe(true);

      // Verify non-school days
      const day1 = getCalendarRes.body.days.find((d: any) => d.date.startsWith('2024-03-01'));
      expect(day1.isSchoolDay).toBe(false);

      // ========== STEP 4: Query specific day with events ==========
      const getDayEventsRes = await request(app)
        .get('/api/calendar/days/2024-03-06')
        .set('Authorization', `Bearer ${token}`);

      expect(getDayEventsRes.status).toBe(200);
      expect(Array.isArray(getDayEventsRes.body)).toBe(true);
      expect(getDayEventsRes.body.length).toBe(2); // Should have 2 events
      
      const eventTitles = getDayEventsRes.body.map((e: any) => e.title);
      expect(eventTitles).toContain('Examen de Matemáticas');
      expect(eventTitles).toContain('Reunión de Padres');

      // ========== STEP 5: Query day with one event ==========
      const getDay1EventsRes = await request(app)
        .get('/api/calendar/days/2024-03-04')
        .set('Authorization', `Bearer ${token}`);

      expect(getDay1EventsRes.status).toBe(200);
      expect(getDay1EventsRes.body.length).toBe(1);
      expect(getDay1EventsRes.body[0].title).toBe('Inicio de Semana');

      // ========== STEP 6: Query day with no events ==========
      const getDayNoEventsRes = await request(app)
        .get('/api/calendar/days/2024-03-11')
        .set('Authorization', `Bearer ${token}`);

      expect(getDayNoEventsRes.status).toBe(200);
      expect(Array.isArray(getDayNoEventsRes.body)).toBe(true);
      expect(getDayNoEventsRes.body.length).toBe(0); // No events

      // ========== STEP 7: Query non-school day (should return empty) ==========
      const getNonSchoolDayRes = await request(app)
        .get('/api/calendar/days/2024-03-01')
        .set('Authorization', `Bearer ${token}`);

      expect(getNonSchoolDayRes.status).toBe(200);
      expect(Array.isArray(getNonSchoolDayRes.body)).toBe(true);
      expect(getNonSchoolDayRes.body.length).toBe(0);
    });

    it('should handle different months correctly', async () => {
      await createTeacher({
        username: 'teacher_months',
        password: 'password123',
        fullName: 'Month Teacher',
        email: 'months@school.edu'
      });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ username: 'teacher_months', password: 'password123' });

      const token = loginRes.body.token;

      // Test February (28 days in non-leap year)
      const feb2023Res = await request(app)
        .get('/api/calendar/2023/2')
        .set('Authorization', `Bearer ${token}`);

      expect(feb2023Res.status).toBe(200);
      expect(feb2023Res.body.days.length).toBe(28);

      // Test February (29 days in leap year)
      const feb2024Res = await request(app)
        .get('/api/calendar/2024/2')
        .set('Authorization', `Bearer ${token}`);

      expect(feb2024Res.status).toBe(200);
      expect(feb2024Res.body.days.length).toBe(29);

      // Test January (31 days)
      const jan2024Res = await request(app)
        .get('/api/calendar/2024/1')
        .set('Authorization', `Bearer ${token}`);

      expect(jan2024Res.status).toBe(200);
      expect(jan2024Res.body.days.length).toBe(31);

      // Test April (30 days)
      const apr2024Res = await request(app)
        .get('/api/calendar/2024/4')
        .set('Authorization', `Bearer ${token}`);

      expect(apr2024Res.status).toBe(200);
      expect(apr2024Res.body.days.length).toBe(30);
    });
  });
});
