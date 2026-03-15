import { Router, Request, Response } from 'express';
import { NotificationService } from '../modules/notifications/notification.service';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '../models/User';
import { 
  validateNotificationCreation,
  validateUUIDParam,
  validateDateRangeQuery
} from '../middleware/validation.middleware';
import { 
  validateNotificationReferentialIntegrity,
  validateNotificationExists,
  validateParentExists
} from '../middleware/referential-integrity.middleware';
import {
  authorizeTeacherSelf,
  authorizeParentSelf,
  authorizeTeacherStudent,
  authorizeTeacherNotification,
  authorizeParentNotification
} from '../middleware/authorization.middleware';

const router = Router();
const notificationService = new NotificationService();

/**
 * POST /api/teachers/:teacherId/notifications
 * Create and send a notification to multiple parents
 * Requires authentication as TEACHER
 * Body: { subjectId, studentId, courseId, content, parentIds }
 */
router.post(
  '/teachers/:teacherId/notifications',
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('teacherId'),
  authorizeTeacherSelf(),
  ...validateNotificationCreation(),
  ...validateNotificationReferentialIntegrity(),
  authorizeTeacherStudent(),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { teacherId } = req.params;
      const { subjectId, studentId, courseId, content, parentIds } = req.body;

      // Create notification (validation and authorization already done by middleware)
      const notification = await notificationService.createNotification({
        teacherId,
        subjectId,
        studentId,
        courseId,
        content,
        parentIds
      });

      res.status(201).json(notification);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create notification';
      
      res.status(500).json({
        error: {
          code: 'CREATE_NOTIFICATION_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  }
);

/**
 * GET /api/teachers/:teacherId/notifications
 * Get notifications sent by a teacher with optional filters
 * Query parameters:
 *   - studentId: Filter by student
 *   - subjectId: Filter by subject
 *   - startDate: Filter by start date (ISO format)
 *   - endDate: Filter by end date (ISO format)
 * Requires authentication as TEACHER
 */
router.get(
  '/teachers/:teacherId/notifications',
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('teacherId'),
  authorizeTeacherSelf(),
  validateDateRangeQuery(),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { teacherId } = req.params;
      const { studentId, subjectId, startDate, endDate } = req.query;

      // Build filters
      const filters: any = {};
      if (studentId) filters.studentId = studentId as string;
      if (subjectId) filters.subjectId = subjectId as string;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);

      // Get notifications
      const notifications = await notificationService.getNotificationsByTeacher(
        teacherId,
        filters
      );

      res.json(notifications);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to retrieve notifications';
      res.status(500).json({
        error: {
          code: 'GET_NOTIFICATIONS_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  }
);

/**
 * GET /api/parents/:parentId/notifications
 * Get notifications received by a parent with optional filters
 * Query parameters:
 *   - studentId: Filter by student
 *   - subjectId: Filter by subject
 *   - startDate: Filter by start date (ISO format)
 *   - endDate: Filter by end date (ISO format)
 *   - onlyUnread: Filter to show only unread notifications (true/false)
 * Requires authentication as PARENT
 */
router.get(
  '/parents/:parentId/notifications',
  authenticate,
  authorize([Role.PARENT]),
  validateUUIDParam('parentId'),
  authorizeParentSelf(),
  validateDateRangeQuery(),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { parentId } = req.params;
      const { studentId, subjectId, startDate, endDate, onlyUnread } = req.query;

      // Build filters
      const filters: any = {};
      if (studentId) filters.studentId = studentId as string;
      if (subjectId) filters.subjectId = subjectId as string;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);
      if (onlyUnread === 'true') filters.onlyUnread = true;

      // Get notifications
      const notifications = await notificationService.getNotificationsForParent(
        parentId,
        filters
      );

      res.json(notifications);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to retrieve notifications';
      res.status(500).json({
        error: {
          code: 'GET_NOTIFICATIONS_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  }
);

/**
 * POST /api/notifications/:notificationId/confirm
 * Confirm reading of a notification by a parent
 * Body: { parentId }
 * Requires authentication as PARENT
 */
router.post(
  '/notifications/:notificationId/confirm',
  authenticate,
  authorize([Role.PARENT]),
  validateUUIDParam('notificationId'),
  validateNotificationExists('notificationId'),
  validateParentExists('parentId'),
  authorizeParentNotification(),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { notificationId } = req.params;
      const { parentId } = req.body;

      // Confirm reading (validation and authorization already done by middleware)
      const confirmation = await notificationService.confirmReading(
        notificationId,
        parentId
      );

      res.json(confirmation);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to confirm reading';
      
      res.status(500).json({
        error: {
          code: 'CONFIRM_READING_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  }
);

/**
 * GET /api/notifications/:notificationId/status
 * Get confirmation status for a notification
 * Shows which parents have confirmed reading
 * Requires authentication as TEACHER
 */
router.get(
  '/notifications/:notificationId/status',
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('notificationId'),
  validateNotificationExists('notificationId'),
  authorizeTeacherNotification(),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { notificationId } = req.params;

      // Get confirmation status (validation and authorization already done by middleware)
      const status = await notificationService.getConfirmationStatus(notificationId);

      res.json(status);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to retrieve confirmation status';
      
      res.status(500).json({
        error: {
          code: 'GET_STATUS_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  }
);

export default router;
