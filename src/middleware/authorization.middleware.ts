import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/database';
import { Role } from '../models/User';
import { Subject } from '../models/Subject';
import { SubjectCourse } from '../models/SubjectCourse';
import { StudentParent } from '../models/StudentParent';
import { Notification } from '../models/Notification';
import { ReadConfirmation } from '../models/ReadConfirmation';

/**
 * Authorization middleware to validate resource-level access
 * These middlewares ensure users can only access resources they own or have permission to access
 */

/**
 * Validates that a teacher can only access their own teacher resources
 * Checks if the teacherId in the route matches the authenticated user's ID
 */
export const authorizeTeacherSelf = () => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { teacherId } = req.params;
    
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'NOT_AUTHENTICATED',
          message: 'User must be authenticated',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    if (req.user.role !== Role.TEACHER) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Only teachers can access teacher resources',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    if (req.user.userId !== teacherId) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You can only access your own resources',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    next();
  };
};

/**
 * Validates that a parent can only access their own parent resources
 * Checks if the parentId in the route matches the authenticated user's ID
 */
export const authorizeParentSelf = () => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { parentId } = req.params;
    
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'NOT_AUTHENTICATED',
          message: 'User must be authenticated',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    if (req.user.role !== Role.PARENT) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Only parents can access parent resources',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    if (req.user.userId !== parentId) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You can only access your own resources',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    next();
  };
};

/**
 * Validates that a teacher owns the specified subject
 * Checks if the subject belongs to the authenticated teacher
 */
export const authorizeTeacherSubject = () => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { subjectId } = req.body.subjectId ? req.body : req.params;
      
      if (!req.user) {
        res.status(401).json({
          error: {
            code: 'NOT_AUTHENTICATED',
            message: 'User must be authenticated',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      if (req.user.role !== Role.TEACHER) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Only teachers can access subject resources',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      const subjectRepository = AppDataSource.getRepository(Subject);
      const subject = await subjectRepository.findOne({
        where: { id: subjectId }
      });

      if (!subject) {
        res.status(404).json({
          error: {
            code: 'SUBJECT_NOT_FOUND',
            message: 'Subject not found',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      if (subject.teacherId !== req.user.userId) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'You can only access your own subjects',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      next();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authorization failed';
      res.status(500).json({
        error: {
          code: 'AUTHORIZATION_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  };
};

/**
 * Validates that a teacher can send notifications about a specific student
 * Checks if the teacher teaches the subject in the student's course
 */
export const authorizeTeacherStudent = () => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { subjectId, courseId } = req.body;
      
      if (!req.user) {
        res.status(401).json({
          error: {
            code: 'NOT_AUTHENTICATED',
            message: 'User must be authenticated',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      if (req.user.role !== Role.TEACHER) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Only teachers can send notifications',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      // Verify that the subject belongs to the teacher
      const subjectRepository = AppDataSource.getRepository(Subject);
      const subject = await subjectRepository.findOne({
        where: { id: subjectId }
      });

      if (!subject) {
        res.status(404).json({
          error: {
            code: 'SUBJECT_NOT_FOUND',
            message: 'Subject not found',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      if (subject.teacherId !== req.user.userId) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'You can only send notifications for your own subjects',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      // Verify that the teacher teaches this subject in this course
      const subjectCourseRepository = AppDataSource.getRepository(SubjectCourse);
      const subjectCourse = await subjectCourseRepository.findOne({
        where: { subjectId, courseId }
      });

      if (!subjectCourse) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'You do not teach this subject in this course',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      next();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authorization failed';
      res.status(500).json({
        error: {
          code: 'AUTHORIZATION_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  };
};

/**
 * Validates that a parent can only access notifications for their children
 * Checks if the parent is associated with the student in the notification
 */
export const authorizeParentNotification = () => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { notificationId } = req.params;
      const { parentId } = req.body.parentId ? req.body : req.params;
      
      if (!req.user) {
        res.status(401).json({
          error: {
            code: 'NOT_AUTHENTICATED',
            message: 'User must be authenticated',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      if (req.user.role !== Role.PARENT) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Only parents can access parent notifications',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      // Verify the parent is accessing their own notifications
      if (req.user.userId !== parentId) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'You can only access your own notifications',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      // Verify the parent is a recipient of this notification
      const readConfirmationRepository = AppDataSource.getRepository(ReadConfirmation);
      const readConfirmation = await readConfirmationRepository.findOne({
        where: { notificationId, parentId }
      });

      if (!readConfirmation) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'You are not a recipient of this notification',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      next();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authorization failed';
      res.status(500).json({
        error: {
          code: 'AUTHORIZATION_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  };
};

/**
 * Validates that a teacher owns the notification they're trying to access
 * Checks if the notification was sent by the authenticated teacher
 */
export const authorizeTeacherNotification = () => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { notificationId } = req.params;
      
      if (!req.user) {
        res.status(401).json({
          error: {
            code: 'NOT_AUTHENTICATED',
            message: 'User must be authenticated',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      if (req.user.role !== Role.TEACHER) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Only teachers can access teacher notifications',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      const notificationRepository = AppDataSource.getRepository(Notification);
      const notification = await notificationRepository.findOne({
        where: { id: notificationId }
      });

      if (!notification) {
        res.status(404).json({
          error: {
            code: 'NOTIFICATION_NOT_FOUND',
            message: 'Notification not found',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      if (notification.teacherId !== req.user.userId) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'You can only access your own notifications',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      next();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authorization failed';
      res.status(500).json({
        error: {
          code: 'AUTHORIZATION_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  };
};

/**
 * Validates that a parent can only access students that are their children
 * Checks if the parent is associated with the student
 */
export const authorizeParentStudent = () => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { studentId } = req.params;
      
      if (!req.user) {
        res.status(401).json({
          error: {
            code: 'NOT_AUTHENTICATED',
            message: 'User must be authenticated',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      if (req.user.role !== Role.PARENT) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Only parents can access student information',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      const studentParentRepository = AppDataSource.getRepository(StudentParent);
      const studentParent = await studentParentRepository.findOne({
        where: { studentId, parentId: req.user.userId }
      });

      if (!studentParent) {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'You can only access information about your own children',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      next();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authorization failed';
      res.status(500).json({
        error: {
          code: 'AUTHORIZATION_ERROR',
          message,
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
    }
  };
};
