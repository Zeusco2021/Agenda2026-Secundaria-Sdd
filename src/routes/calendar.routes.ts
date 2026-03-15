import { Router, Request, Response } from 'express';
import { CalendarService } from '../modules/calendar/calendar.service';
import { authenticate } from '../middleware/auth.middleware';
import { 
  validateYearMonthParams,
  isValidDateString
} from '../middleware/validation.middleware';
import { ValidationError } from '../middleware/errors';

const router = Router();
const calendarService = new CalendarService();

/**
 * GET /api/calendar/days/:date
 * Get events for a specific date
 * Date format: YYYY-MM-DD
 * Requires authentication
 * NOTE: This route must come BEFORE /api/calendar/:year/:month to avoid conflicts
 */
router.get('/calendar/days/:date', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { date } = req.params;

    // Validate date format
    if (!isValidDateString(date)) {
      throw new ValidationError(
        'Invalid date format. Expected YYYY-MM-DD',
        { date }
      );
    }

    // Parse date components to avoid timezone issues
    const [yearStr, monthStr, dayStr] = date.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const day = parseInt(dayStr, 10);
    
    // Create date in local timezone
    const parsedDate = new Date(year, month - 1, day);

    // Get events for the day
    const events = await calendarService.getSchoolDayEvents(parsedDate);

    res.json(events);
  } catch (error) {
    throw error;
  }
});

/**
 * GET /api/calendar/:year/:month
 * Get monthly calendar with all days marked as school day or not
 * Requires authentication
 */
router.get('/calendar/:year/:month', authenticate, validateYearMonthParams(), async (req: Request, res: Response): Promise<void> => {
  try {
    const year = parseInt(req.params.year, 10);
    const month = parseInt(req.params.month, 10);

    // Get calendar (validation already done by middleware)
    const calendar = await calendarService.getMonthCalendar(year, month);

    res.json(calendar);
  } catch (error) {
    throw error;
  }
});

/**
 * POST /api/calendar/school-days
 * Mark a date as a school day
 * Body: { date: string } - Date in YYYY-MM-DD format
 * Requires authentication
 */
router.post('/calendar/school-days', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { date } = req.body;

    // Validate input
    if (!date) {
      throw new ValidationError('date is required in request body');
    }

    // Validate date format
    if (!isValidDateString(date)) {
      throw new ValidationError(
        'Invalid date format. Expected YYYY-MM-DD',
        { date }
      );
    }

    // Parse date components to avoid timezone issues
    const [yearStr, monthStr, dayStr] = date.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const day = parseInt(dayStr, 10);
    
    // Create date in local timezone
    const parsedDate = new Date(year, month - 1, day);

    // Mark as school day
    const schoolDay = await calendarService.markAsSchoolDay(parsedDate);

    res.status(201).json({
      id: schoolDay.id,
      date: schoolDay.date
    });
  } catch (error) {
    throw error;
  }
});

export default router;
