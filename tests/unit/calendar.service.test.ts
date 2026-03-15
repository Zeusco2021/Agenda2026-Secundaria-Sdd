import { CalendarService } from '../../src/modules/calendar/calendar.service';
import { AppDataSource } from '../../src/config/database';
import { SchoolDay } from '../../src/models/SchoolDay';
import { SchoolDayEvent } from '../../src/models/SchoolDayEvent';
import { randomUUID } from 'crypto';

describe('CalendarService', () => {
  let calendarService: CalendarService;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    calendarService = new CalendarService();
  });

  afterAll(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  beforeEach(async () => {
    // Clean up database before each test - order matters due to foreign keys
    const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);
    const schoolDayRepo = AppDataSource.getRepository(SchoolDay);

    await schoolDayEventRepo.createQueryBuilder().delete().execute();
    await schoolDayRepo.createQueryBuilder().delete().execute();
  });

  describe('getMonthCalendar', () => {
    it('should return calendar with 31 days for January', async () => {
      const result = await calendarService.getMonthCalendar(2024, 1);

      expect(result.year).toBe(2024);
      expect(result.month).toBe(1);
      expect(result.days).toHaveLength(31);
      expect(result.days[0].date.getDate()).toBe(1);
      expect(result.days[30].date.getDate()).toBe(31);
    });

    it('should return calendar with 29 days for February in leap year', async () => {
      const result = await calendarService.getMonthCalendar(2024, 2);

      expect(result.year).toBe(2024);
      expect(result.month).toBe(2);
      expect(result.days).toHaveLength(29);
    });

    it('should return calendar with 28 days for February in non-leap year', async () => {
      const result = await calendarService.getMonthCalendar(2023, 2);

      expect(result.year).toBe(2023);
      expect(result.month).toBe(2);
      expect(result.days).toHaveLength(28);
    });

    it('should return calendar with 30 days for April', async () => {
      const result = await calendarService.getMonthCalendar(2024, 4);

      expect(result.year).toBe(2024);
      expect(result.month).toBe(4);
      expect(result.days).toHaveLength(30);
    });

    it('should mark school days correctly', async () => {
      // Use the service to mark a school day
      const date = new Date(2024, 0, 15);
      await calendarService.markAsSchoolDay(date);
      
      // Verify it was marked
      const isMarked = await calendarService.isSchoolDay(date);
      expect(isMarked).toBe(true);

      const result = await calendarService.getMonthCalendar(2024, 1);

      // Day 15 should be marked as school day
      const day15 = result.days.find(d => d.date.getDate() === 15);
      expect(day15).toBeDefined();
      expect(day15?.isSchoolDay).toBe(true);

      // Other days should not be school days
      const day1 = result.days.find(d => d.date.getDate() === 1);
      expect(day1?.isSchoolDay).toBe(false);
    });

    it('should indicate when school days have events', async () => {
      // Use the service to mark a school day
      const date = new Date(2024, 0, 15);
      const schoolDay = await calendarService.markAsSchoolDay(date);

      const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);
      const event = schoolDayEventRepo.create({
        id: randomUUID(),
        schoolDayId: schoolDay.id,
        title: 'Test Event',
        description: 'Test Description'
      });
      await schoolDayEventRepo.save(event);

      const result = await calendarService.getMonthCalendar(2024, 1);

      const day15 = result.days.find(d => d.date.getDate() === 15);
      expect(day15?.isSchoolDay).toBe(true);
      expect(day15?.hasEvents).toBe(true);
    });

    it('should throw error for invalid month', async () => {
      await expect(calendarService.getMonthCalendar(2024, 0)).rejects.toThrow('Month must be between 1 and 12');
      await expect(calendarService.getMonthCalendar(2024, 13)).rejects.toThrow('Month must be between 1 and 12');
    });
  });

  describe('getSchoolDayEvents', () => {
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

      const result = await calendarService.getSchoolDayEvents(date);

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Event 1');
      expect(result[0].description).toBe('Description 1');
      expect(result[1].title).toBe('Event 2');
      expect(result[1].description).toBeNull();
    });

    it('should return empty array for non-school day', async () => {
      const date = new Date(2024, 0, 15);
      const result = await calendarService.getSchoolDayEvents(date);

      expect(result).toEqual([]);
    });

    it('should return empty array for school day with no events', async () => {
      const date = new Date(2024, 0, 15);
      
      // Create school day without events
      const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
      const schoolDay = schoolDayRepo.create({
        id: randomUUID(),
        date: new Date(date.getFullYear(), date.getMonth(), date.getDate())
      });
      await schoolDayRepo.save(schoolDay);

      const result = await calendarService.getSchoolDayEvents(date);

      expect(result).toEqual([]);
    });
  });

  describe('markAsSchoolDay', () => {
    it('should create a new school day', async () => {
      const date = new Date(2024, 0, 15);
      const result = await calendarService.markAsSchoolDay(date);

      expect(result.id).toBeDefined();
      expect(result.date.getFullYear()).toBe(2024);
      expect(result.date.getMonth()).toBe(0);
      expect(result.date.getDate()).toBe(15);

      // Verify it was saved
      const isSchoolDay = await calendarService.isSchoolDay(date);
      expect(isSchoolDay).toBe(true);
    });

    it('should return existing school day if already marked', async () => {
      const date = new Date(2024, 0, 15);
      
      // Mark first time
      const first = await calendarService.markAsSchoolDay(date);
      
      // Mark second time
      const second = await calendarService.markAsSchoolDay(date);

      // Should return the same school day
      expect(second.id).toBe(first.id);
    });

    it('should normalize date to start of day', async () => {
      const date1 = new Date(2024, 0, 15, 10, 30, 45);
      const date2 = new Date(2024, 0, 15, 23, 59, 59);
      
      await calendarService.markAsSchoolDay(date1);
      await calendarService.markAsSchoolDay(date2);

      // Should be the same school day (normalized to same date)
      const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
      const count = await schoolDayRepo.count();
      expect(count).toBe(1);
    });
  });

  describe('isSchoolDay', () => {
    it('should return true for marked school day', async () => {
      const date = new Date(2024, 0, 15);
      await calendarService.markAsSchoolDay(date);

      const result = await calendarService.isSchoolDay(date);
      expect(result).toBe(true);
    });

    it('should return false for non-school day', async () => {
      const date = new Date(2024, 0, 15);
      const result = await calendarService.isSchoolDay(date);
      expect(result).toBe(false);
    });

    it('should handle date normalization correctly', async () => {
      const date1 = new Date(2024, 0, 15, 0, 0, 0);
      await calendarService.markAsSchoolDay(date1);

      const date2 = new Date(2024, 0, 15, 23, 59, 59);
      const result = await calendarService.isSchoolDay(date2);
      
      expect(result).toBe(true);
    });
  });

  describe('Property-Based Tests', () => {
    describe('Property 11: Calendario mensual contiene todos los días del mes', () => {
      it('should return calendar with correct number of days for any valid month/year', async () => {
        const fc = require('fast-check');

        /**
         * **Validates: Requirements 5.1**
         * 
         * Property: For any valid month (1-12) and year, the calendar returned must contain
         * exactly all days of that month (28-31 days depending on the month and leap year),
         * each with its isSchoolDay indicator.
         */
        await fc.assert(
          fc.asyncProperty(
            fc.integer({ min: 2020, max: 2030 }),
            fc.integer({ min: 1, max: 12 }),
            async (year: number, month: number) => {
              // Get the calendar for the generated month/year
              const result = await calendarService.getMonthCalendar(year, month);

              // Calculate expected number of days in this month
              const expectedDays = new Date(year, month, 0).getDate();

              // Verify the calendar has the correct structure
              expect(result.year).toBe(year);
              expect(result.month).toBe(month);
              expect(result.days).toHaveLength(expectedDays);

              // Verify each day has the required properties
              result.days.forEach((day: any, index: number) => {
                expect(day.date).toBeInstanceOf(Date);
                expect(day.date.getDate()).toBe(index + 1);
                expect(day.date.getMonth()).toBe(month - 1);
                expect(day.date.getFullYear()).toBe(year);
                expect(typeof day.isSchoolDay).toBe('boolean');
                expect(typeof day.hasEvents).toBe('boolean');
              });

              // Verify all days are present and in order
              const dayNumbers = result.days.map((d: any) => d.date.getDate());
              const expectedDayNumbers = Array.from({ length: expectedDays }, (_, i) => i + 1);
              expect(dayNumbers).toEqual(expectedDayNumbers);
            }
          ),
          { numRuns: 100 }
        );
      });
    });
  });

  describe('Property-Based Tests', () => {
    describe('Property 11: Calendario mensual contiene todos los días del mes', () => {
      it('should return calendar with correct number of days for any valid month/year', async () => {
        const fc = require('fast-check');

        /**
         * **Validates: Requirements 5.1**
         *
         * Property: For any valid month (1-12) and year, the calendar returned must contain
         * exactly all days of that month (28-31 days depending on the month and leap year),
         * each with its isSchoolDay indicator.
         */
        await fc.assert(
          fc.asyncProperty(
            fc.integer({ min: 2020, max: 2030 }),
            fc.integer({ min: 1, max: 12 }),
            async (year: number, month: number) => {
              // Get the calendar for the generated month/year
              const result = await calendarService.getMonthCalendar(year, month);

              // Calculate expected number of days in this month
              const expectedDays = new Date(year, month, 0).getDate();

              // Verify the calendar has the correct structure
              expect(result.year).toBe(year);
              expect(result.month).toBe(month);
              expect(result.days).toHaveLength(expectedDays);

              // Verify each day has the required properties
              result.days.forEach((day: any, index: number) => {
                expect(day.date).toBeInstanceOf(Date);
                expect(day.date.getDate()).toBe(index + 1);
                expect(day.date.getMonth()).toBe(month - 1);
                expect(day.date.getFullYear()).toBe(year);
                expect(typeof day.isSchoolDay).toBe('boolean');
                expect(typeof day.hasEvents).toBe('boolean');
              });

              // Verify all days are present and in order
              const dayNumbers = result.days.map((d: any) => d.date.getDate());
              const expectedDayNumbers = Array.from({ length: expectedDays }, (_, i) => i + 1);
              expect(dayNumbers).toEqual(expectedDayNumbers);
            }
          ),
          { numRuns: 100 }
        );
      });
    });

    describe('Property 12: Días escolares están marcados correctamente', () => {
      it('should correctly mark school days and reflect them in calendar queries', async () => {
        const fc = require('fast-check');

        /**
         * **Validates: Requirements 5.2**
         *
         * Property: For any day in the calendar, the system must clearly indicate
         * if it is a school day (isSchoolDay = true) or not (isSchoolDay = false),
         * based on the stored configuration.
         */
        await fc.assert(
          fc.asyncProperty(
            // Generate a year, month, and a set of day numbers to mark as school days
            fc.integer({ min: 2020, max: 2030 }),
            fc.integer({ min: 1, max: 12 }),
            fc.array(fc.integer({ min: 1, max: 28 }), { minLength: 0, maxLength: 10 }).map((arr: number[]) => [...new Set(arr)]),
            async (year: number, month: number, schoolDayNumbers: number[]) => {
              // Clean up before this test iteration
              const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);
              const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
              await schoolDayEventRepo.createQueryBuilder().delete().execute();
              await schoolDayRepo.createQueryBuilder().delete().execute();

              // Mark the selected days as school days
              const markedDates: Date[] = [];
              for (const dayNum of schoolDayNumbers) {
                const date = new Date(year, month - 1, dayNum);
                await calendarService.markAsSchoolDay(date);
                markedDates.push(date);
              }

              // Query the calendar for this month
              const calendar = await calendarService.getMonthCalendar(year, month);

              // Verify each day in the calendar
              for (const calendarDay of calendar.days) {
                const dayNumber = calendarDay.date.getDate();
                const shouldBeSchoolDay = schoolDayNumbers.includes(dayNumber);

                // Verify isSchoolDay matches what we marked
                expect(calendarDay.isSchoolDay).toBe(shouldBeSchoolDay);

                // Also verify using isSchoolDay method
                const isSchoolDayResult = await calendarService.isSchoolDay(calendarDay.date);
                expect(isSchoolDayResult).toBe(shouldBeSchoolDay);
              }

              // Verify marked days are indeed school days
              for (const markedDate of markedDates) {
                const isSchoolDayResult = await calendarService.isSchoolDay(markedDate);
                expect(isSchoolDayResult).toBe(true);
              }

              // Verify unmarked days are not school days
              const allDaysInMonth = new Date(year, month, 0).getDate();
              for (let day = 1; day <= allDaysInMonth; day++) {
                if (!schoolDayNumbers.includes(day)) {
                  const date = new Date(year, month - 1, day);
                  const isSchoolDayResult = await calendarService.isSchoolDay(date);
                  expect(isSchoolDayResult).toBe(false);
                }
              }
            }
          ),
          { numRuns: 100 }
        );
      });
    });

    describe('Property 13: Días escolares retornan sus eventos', () => {
      it('should return all events for school days with correct titles and descriptions', async () => {
        const fc = require('fast-check');

        /**
         * **Validates: Requirements 5.4**
         *
         * Property: For any school day with scheduled events, when querying that specific day,
         * the system must return all associated events with their titles and descriptions.
         * For non-school days, the system must return an empty array.
         */
        await fc.assert(
          fc.asyncProperty(
            // Generate a year, month, day, and a set of events
            fc.integer({ min: 2020, max: 2030 }),
            fc.integer({ min: 1, max: 12 }),
            fc.integer({ min: 1, max: 28 }),
            fc.array(
              fc.record({
                title: fc.string({ minLength: 1, maxLength: 100 }),
                description: fc.option(fc.string({ minLength: 0, maxLength: 500 }), { nil: null })
              }),
              { minLength: 0, maxLength: 5 }
            ),
            async (year: number, month: number, day: number, events: Array<{ title: string; description: string | null }>) => {
              // Clean up before this test iteration
              const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);
              const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
              await schoolDayEventRepo.createQueryBuilder().delete().execute();
              await schoolDayRepo.createQueryBuilder().delete().execute();

              const date = new Date(year, month - 1, day);

              if (events.length > 0) {
                // Create school day with events
                const schoolDay = await calendarService.markAsSchoolDay(date);

                // Create events for this school day
                for (const eventData of events) {
                  const event = schoolDayEventRepo.create({
                    id: randomUUID(),
                    schoolDayId: schoolDay.id,
                    title: eventData.title,
                    description: eventData.description
                  });
                  await schoolDayEventRepo.save(event);
                }

                // Query events for this school day
                const result = await calendarService.getSchoolDayEvents(date);

                // Verify all events are returned
                expect(result).toHaveLength(events.length);

                // Verify each event has correct title and description
                for (let i = 0; i < events.length; i++) {
                  const expectedEvent = events[i];
                  const actualEvent = result.find(e => e.title === expectedEvent.title);
                  
                  expect(actualEvent).toBeDefined();
                  expect(actualEvent?.title).toBe(expectedEvent.title);
                  expect(actualEvent?.description).toBe(expectedEvent.description);
                  expect(actualEvent?.date).toBeInstanceOf(Date);
                }
              } else {
                // Test with no events (either school day with no events or non-school day)
                const shouldCreateSchoolDay = Math.random() > 0.5;
                
                if (shouldCreateSchoolDay) {
                  // Create school day but don't add events
                  await calendarService.markAsSchoolDay(date);
                }

                // Query events - should return empty array
                const result = await calendarService.getSchoolDayEvents(date);
                expect(result).toEqual([]);
              }
            }
          ),
          { numRuns: 100 }
        );
      });
    });
  });
});

