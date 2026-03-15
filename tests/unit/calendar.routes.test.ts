import request from 'supertest';
import express, { Express } from 'express';
import calendarRoutes from '../../src/routes/calendar.routes';
import { CalendarService } from '../../src/modules/calendar/calendar.service';
import { AppDataSource } from '../../src/config/database';
import { SchoolDay } from '../../src/models/SchoolDay';
import { SchoolDayEvent } from '../../src/models/SchoolDayEvent';
import { randomUUID } from 'crypto';

// Mock authentication middleware
jest.mock('../../src/middleware/auth.middleware', () => ({
  authenticate: (req: any, _res: any, next: any) => {
    req.user = { userId: 'test-user-id', role: 'TEACHER' };
    next();
  }
}));

describe('Calendar Routes', () => {
  let app: Express;
  let calendarService: CalendarService;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    
    app = express();
    app.use(express.json());
    app.use('/api', calendarRoutes);
    
    calendarService = new CalendarService();
  });

  afterAll(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  beforeEach(async () => {
    // Clean up database before each test
    const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);
    const schoolDayRepo = AppDataSource.getRepository(SchoolDay);

    await schoolDayEventRepo.createQueryBuilder().delete().execute();
    await schoolDayRepo.createQueryBuilder().delete().execute();
  });

  describe('GET /api/calendar/:year/:month', () => {
    it('should return monthly calendar with 31 days for January', async () => {
      const response = await request(app)
        .get('/api/calendar/2024/1')
        .expect(200);

      expect(response.body.year).toBe(2024);
      expect(response.body.month).toBe(1);
      expect(response.body.days).toHaveLength(31);
      expect(response.body.days[0].isSchoolDay).toBe(false);
    });

    it('should return monthly calendar with 29 days for February in leap year', async () => {
      const response = await request(app)
        .get('/api/calendar/2024/2')
        .expect(200);

      expect(response.body.year).toBe(2024);
      expect(response.body.month).toBe(2);
      expect(response.body.days).toHaveLength(29);
    });

    it('should return monthly calendar with 28 days for February in non-leap year', async () => {
      const response = await request(app)
        .get('/api/calendar/2023/2')
        .expect(200);

      expect(response.body.year).toBe(2023);
      expect(response.body.month).toBe(2);
      expect(response.body.days).toHaveLength(28);
    });

    it('should mark school days correctly in calendar', async () => {
      // Mark a school day
      const date = new Date(2024, 0, 15);
      await calendarService.markAsSchoolDay(date);

      const response = await request(app)
        .get('/api/calendar/2024/1')
        .expect(200);

      const day15 = response.body.days.find((d: any) => new Date(d.date).getDate() === 15);
      expect(day15.isSchoolDay).toBe(true);

      const day1 = response.body.days.find((d: any) => new Date(d.date).getDate() === 1);
      expect(day1.isSchoolDay).toBe(false);
    });

    it('should return 400 for invalid month (too low)', async () => {
      const response = await request(app)
        .get('/api/calendar/2024/0')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_MONTH');
      expect(response.body.error.message).toContain('Month must be between 1 and 12');
    });

    it('should return 400 for invalid month (too high)', async () => {
      const response = await request(app)
        .get('/api/calendar/2024/13')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_MONTH');
    });

    it('should return 400 for non-numeric year', async () => {
      const response = await request(app)
        .get('/api/calendar/abc/1')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_PARAMETERS');
    });

    it('should return 400 for non-numeric month', async () => {
      const response = await request(app)
        .get('/api/calendar/2024/abc')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_PARAMETERS');
    });
  });

  describe('GET /api/calendar/days/:date', () => {
    it('should return events for a school day', async () => {
      const date = new Date(2024, 0, 15);
      
      // Create school day
      const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
      const schoolDay = schoolDayRepo.create({
        id: randomUUID(),
        date: new Date(date.getFullYear(), date.getMonth(), date.getDate())
      });
      await schoolDayRepo.save(schoolDay);

      // Create events
      const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);
      const event1 = schoolDayEventRepo.create({
        id: randomUUID(),
        schoolDayId: schoolDay.id,
        title: 'Event 1',
        description: 'Description 1'
      });
      const event2 = schoolDayEventRepo.create({
        id: randomUUID(),
        schoolDayId: schoolDay.id,
        title: 'Event 2',
        description: null
      });
      await schoolDayEventRepo.save([event1, event2]);

      const response = await request(app)
        .get('/api/calendar/days/2024-01-15')
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0].title).toBe('Event 1');
      expect(response.body[0].description).toBe('Description 1');
      expect(response.body[1].title).toBe('Event 2');
      expect(response.body[1].description).toBeNull();
    });

    it('should return empty array for non-school day', async () => {
      const response = await request(app)
        .get('/api/calendar/days/2024-01-15')
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return empty array for school day with no events', async () => {
      const date = new Date(2024, 0, 15);
      await calendarService.markAsSchoolDay(date);

      const response = await request(app)
        .get('/api/calendar/days/2024-01-15')
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return 400 for invalid date format', async () => {
      const response = await request(app)
        .get('/api/calendar/days/2024-1-15')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_DATE_FORMAT');
      expect(response.body.error.message).toContain('YYYY-MM-DD format');
    });

    it('should return 400 for invalid date', async () => {
      const response = await request(app)
        .get('/api/calendar/days/2024-02-31')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_DATE');
    });

    it('should return 400 for malformed date', async () => {
      const response = await request(app)
        .get('/api/calendar/days/not-a-date')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_DATE_FORMAT');
    });
  });

  describe('POST /api/calendar/school-days', () => {
    it('should mark a date as school day', async () => {
      const response = await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-01-15' })
        .expect(201);

      expect(response.body.id).toBeDefined();
      expect(response.body.date).toBeDefined();

      // Verify it was marked
      const isSchoolDay = await calendarService.isSchoolDay(new Date(2024, 0, 15));
      expect(isSchoolDay).toBe(true);
    });

    it('should be idempotent - marking same day twice returns same result', async () => {
      const firstResponse = await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-01-15' })
        .expect(201);

      const secondResponse = await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-01-15' })
        .expect(201);

      expect(secondResponse.body.id).toBe(firstResponse.body.id);
    });

    it('should return 400 when date is missing', async () => {
      const response = await request(app)
        .post('/api/calendar/school-days')
        .send({})
        .expect(400);

      expect(response.body.error.code).toBe('MISSING_DATE');
      expect(response.body.error.message).toContain('date is required');
    });

    it('should return 400 for invalid date format', async () => {
      const response = await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-1-15' })
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_DATE_FORMAT');
      expect(response.body.error.message).toContain('YYYY-MM-DD format');
    });

    it('should return 400 for invalid date', async () => {
      const response = await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-02-31' })
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_DATE');
    });

    it('should return 400 for malformed date', async () => {
      const response = await request(app)
        .post('/api/calendar/school-days')
        .send({ date: 'not-a-date' })
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_DATE_FORMAT');
    });
  });

  describe('Integration Tests', () => {
    it('should complete full workflow: mark school day, add events, query calendar, query day', async () => {
      // Step 1: Mark a school day
      const markResponse = await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-01-15' })
        .expect(201);

      const schoolDayId = markResponse.body.id;

      // Step 2: Add events to the school day
      const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);
      const event = schoolDayEventRepo.create({
        id: randomUUID(),
        schoolDayId: schoolDayId,
        title: 'Parent-Teacher Meeting',
        description: 'Annual meeting with parents'
      });
      await schoolDayEventRepo.save(event);

      // Step 3: Query the monthly calendar
      const calendarResponse = await request(app)
        .get('/api/calendar/2024/1')
        .expect(200);

      const day15 = calendarResponse.body.days.find((d: any) => new Date(d.date).getDate() === 15);
      expect(day15.isSchoolDay).toBe(true);
      expect(day15.hasEvents).toBe(true);

      // Step 4: Query the specific day's events
      const eventsResponse = await request(app)
        .get('/api/calendar/days/2024-01-15')
        .expect(200);

      expect(eventsResponse.body).toHaveLength(1);
      expect(eventsResponse.body[0].title).toBe('Parent-Teacher Meeting');
      expect(eventsResponse.body[0].description).toBe('Annual meeting with parents');
    });

    it('should handle multiple school days in same month', async () => {
      // Mark multiple school days
      await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-01-05' })
        .expect(201);

      await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-01-15' })
        .expect(201);

      await request(app)
        .post('/api/calendar/school-days')
        .send({ date: '2024-01-25' })
        .expect(201);

      // Query calendar
      const response = await request(app)
        .get('/api/calendar/2024/1')
        .expect(200);

      const schoolDays = response.body.days.filter((d: any) => d.isSchoolDay);
      expect(schoolDays).toHaveLength(3);

      const schoolDayNumbers = schoolDays.map((d: any) => new Date(d.date).getDate());
      expect(schoolDayNumbers).toContain(5);
      expect(schoolDayNumbers).toContain(15);
      expect(schoolDayNumbers).toContain(25);
    });
  });
});
