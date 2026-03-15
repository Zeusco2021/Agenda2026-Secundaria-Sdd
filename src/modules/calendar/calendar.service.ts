import { AppDataSource } from '../../config/database';
import { SchoolDay } from '../../models/SchoolDay';
import { randomUUID } from 'crypto';

export interface MonthCalendar {
  year: number;
  month: number;
  days: CalendarDay[];
}

export interface CalendarDay {
  date: Date;
  isSchoolDay: boolean;
  hasEvents: boolean;
}

export interface SchoolDayEventInfo {
  id: string;
  title: string;
  description: string | null;
  date: Date;
}

export class CalendarService {
  /**
   * Get the calendar for a specific month with all days marked as school day or not
   * @param year - Year (e.g., 2024)
   * @param month - Month (1-12)
   * @returns MonthCalendar with all days of the month
   */
  async getMonthCalendar(year: number, month: number): Promise<MonthCalendar> {
    // Validate input
    if (month < 1 || month > 12) {
      throw new Error('Month must be between 1 and 12');
    }

    // Calculate number of days in the month
    const daysInMonth = this.getDaysInMonth(year, month);

    // Get all school days for this month
    const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
    
    // Create date strings for the query (YYYY-MM-DD format)
    const startDateStr = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDateStr = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

    const schoolDays = await schoolDayRepo
      .createQueryBuilder('schoolDay')
      .leftJoinAndSelect('schoolDay.events', 'events')
      .where('schoolDay.date >= :startDate', { startDate: startDateStr })
      .andWhere('schoolDay.date <= :endDate', { endDate: endDateStr })
      .getMany();

    // Create a map for quick lookup
    const schoolDayMap = new Map<string, SchoolDay>();
    schoolDays.forEach(sd => {
      const dateKey = this.formatDateKey(sd.date);
      schoolDayMap.set(dateKey, sd);
    });

    // Build calendar days
    const days: CalendarDay[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const dateKey = this.formatDateKey(date);
      const schoolDay = schoolDayMap.get(dateKey);

      days.push({
        date,
        isSchoolDay: schoolDay !== undefined,
        hasEvents: schoolDay ? schoolDay.events.length > 0 : false
      });
    }

    return {
      year,
      month,
      days
    };
  }

  /**
   * Get all events for a specific school day
   * @param date - Date to query
   * @returns Array of events for that day
   */
  async getSchoolDayEvents(date: Date): Promise<SchoolDayEventInfo[]> {
    const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
    
    // Normalize date to start of day for comparison
    const normalizedDate = this.normalizeDate(date);

    const schoolDay = await schoolDayRepo.findOne({
      where: { date: normalizedDate },
      relations: ['events']
    });

    if (!schoolDay) {
      return [];
    }

    // Ensure date is a Date object (TypeORM might return it as a string)
    const schoolDayDate = schoolDay.date instanceof Date 
      ? schoolDay.date 
      : new Date(schoolDay.date);

    return schoolDay.events.map(event => ({
      id: event.id,
      title: event.title,
      description: event.description,
      date: schoolDayDate
    }));
  }

  /**
   * Mark a date as a school day
   * @param date - Date to mark as school day
   * @returns The created or existing SchoolDay
   */
  async markAsSchoolDay(date: Date): Promise<SchoolDay> {
    const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
    
    // Normalize date to start of day
    const normalizedDate = this.normalizeDate(date);

    // Check if already exists
    const existing = await schoolDayRepo.findOne({
      where: { date: normalizedDate }
    });

    if (existing) {
      return existing;
    }

    // Create new school day
    const schoolDay = new SchoolDay();
    schoolDay.id = randomUUID();
    schoolDay.date = normalizedDate;

    return schoolDayRepo.save(schoolDay);
  }

  /**
   * Check if a date is a school day
   * @param date - Date to check
   * @returns true if it's a school day, false otherwise
   */
  async isSchoolDay(date: Date): Promise<boolean> {
    const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
    
    // Normalize date to start of day
    const normalizedDate = this.normalizeDate(date);

    const schoolDay = await schoolDayRepo.findOne({
      where: { date: normalizedDate }
    });

    return schoolDay !== null;
  }

  /**
   * Calculate the number of days in a given month
   * @param year - Year
   * @param month - Month (1-12)
   * @returns Number of days in the month (28-31)
   */
  private getDaysInMonth(year: number, month: number): number {
    // Create date for the first day of the next month, then subtract one day
    // This handles all edge cases including leap years
    return new Date(year, month, 0).getDate();
  }

  /**
   * Normalize a date to midnight (start of day) in local timezone
   * @param date - Date to normalize
   * @returns Normalized date
   */
  private normalizeDate(date: Date): Date {
    const normalized = new Date(date);
    normalized.setHours(0, 0, 0, 0);
    return normalized;
  }

  /**
   * Format a date as a string key for map lookup (YYYY-MM-DD)
   * Handles both Date objects and string dates from PostgreSQL
   * @param date - Date to format (can be Date object or string)
   * @returns Date string key
   */
  private formatDateKey(date: Date | string): string {
    if (typeof date === 'string') {
      // If it's already a string, extract just the date part (YYYY-MM-DD)
      return date.split('T')[0];
    }
    
    const d = date instanceof Date ? date : new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
