import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/database';
import { Teacher } from '../models/Teacher';
import { Parent } from '../models/Parent';
import { Student } from '../models/Student';
import { StudentParent } from '../models/StudentParent';
import { Subject } from '../models/Subject';
import { Course } from '../models/Course';
import { Notification } from '../models/Notification';
import { NotFoundError, ValidationError } from './errors';

/**
 * Referential integrity validation middleware
 * Validates that referenced entities exist in the database
 */

/**
 * Validates that a teacher exists
 */
export function validateTeacherExists(paramName: string = 'teacherId') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const teacherId = req.params[paramName] || req.body[paramName];
      
      if (!teacherId) {
        throw new ValidationError(`${paramName} is required`);
      }
      
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const teacher = await teacherRepo.findOne({ where: { id: teacherId } });
      
      if (!teacher) {
        throw new NotFoundError('Teacher', teacherId);
      }
      
      // Attach teacher to request for later use
      (req as any).teacher = teacher;
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that a parent exists
 */
export function validateParentExists(paramName: string = 'parentId') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parentId = req.params[paramName] || req.body[paramName];
      
      if (!parentId) {
        throw new ValidationError(`${paramName} is required`);
      }
      
      const parentRepo = AppDataSource.getRepository(Parent);
      const parent = await parentRepo.findOne({ where: { id: parentId } });
      
      if (!parent) {
        throw new NotFoundError('Parent', parentId);
      }
      
      // Attach parent to request for later use
      (req as any).parent = parent;
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that a student exists
 */
export function validateStudentExists(paramName: string = 'studentId') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const studentId = req.params[paramName] || req.body[paramName];
      
      if (!studentId) {
        throw new ValidationError(`${paramName} is required`);
      }
      
      const studentRepo = AppDataSource.getRepository(Student);
      const student = await studentRepo.findOne({ 
        where: { id: studentId },
        relations: ['course']
      });
      
      if (!student) {
        throw new NotFoundError('Student', studentId);
      }
      
      // Attach student to request for later use
      (req as any).student = student;
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that a subject exists
 */
export function validateSubjectExists(paramName: string = 'subjectId') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const subjectId = req.params[paramName] || req.body[paramName];
      
      if (!subjectId) {
        throw new ValidationError(`${paramName} is required`);
      }
      
      const subjectRepo = AppDataSource.getRepository(Subject);
      const subject = await subjectRepo.findOne({ 
        where: { id: subjectId },
        relations: ['teacher']
      });
      
      if (!subject) {
        throw new NotFoundError('Subject', subjectId);
      }
      
      // Attach subject to request for later use
      (req as any).subject = subject;
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that a course exists
 */
export function validateCourseExists(paramName: string = 'courseId') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const courseId = req.params[paramName] || req.body[paramName];
      
      if (!courseId) {
        throw new ValidationError(`${paramName} is required`);
      }
      
      const courseRepo = AppDataSource.getRepository(Course);
      const course = await courseRepo.findOne({ where: { id: courseId } });
      
      if (!course) {
        throw new NotFoundError('Course', courseId);
      }
      
      // Attach course to request for later use
      (req as any).course = course;
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that a notification exists
 */
export function validateNotificationExists(paramName: string = 'notificationId') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const notificationId = req.params[paramName] || req.body[paramName];
      
      if (!notificationId) {
        throw new ValidationError(`${paramName} is required`);
      }
      
      const notificationRepo = AppDataSource.getRepository(Notification);
      const notification = await notificationRepo.findOne({ 
        where: { id: notificationId },
        relations: ['teacher', 'subject', 'student', 'course']
      });
      
      if (!notification) {
        throw new NotFoundError('Notification', notificationId);
      }
      
      // Attach notification to request for later use
      (req as any).notification = notification;
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that all parent IDs in an array exist
 */
export function validateParentIdsExist() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { parentIds } = req.body;
      
      if (!parentIds || !Array.isArray(parentIds)) {
        throw new ValidationError('parentIds must be an array');
      }
      
      const parentRepo = AppDataSource.getRepository(Parent);
      
      // Check each parent ID
      const notFoundIds: string[] = [];
      
      for (const parentId of parentIds) {
        const parent = await parentRepo.findOne({ where: { id: parentId } });
        if (!parent) {
          notFoundIds.push(parentId);
        }
      }
      
      if (notFoundIds.length > 0) {
        throw new NotFoundError(
          'Parent(s)',
          notFoundIds.join(', ')
        );
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that a subject belongs to a teacher
 */
export function validateSubjectBelongsToTeacher() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const teacherId = req.params.teacherId;
      const { subjectId } = req.body;
      
      const subjectRepo = AppDataSource.getRepository(Subject);
      const subject = await subjectRepo.findOne({ 
        where: { id: subjectId },
        relations: ['teacher']
      });
      
      if (!subject) {
        throw new NotFoundError('Subject', subjectId);
      }
      
      if (subject.teacher.id !== teacherId) {
        throw new ValidationError(
          `Subject ${subjectId} does not belong to teacher ${teacherId}`,
          { subjectId, teacherId, actualTeacherId: subject.teacher.id }
        );
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that a student belongs to a course
 */
export function validateStudentBelongsToCourse() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { studentId, courseId } = req.body;
      
      const studentRepo = AppDataSource.getRepository(Student);
      const student = await studentRepo.findOne({ 
        where: { id: studentId },
        relations: ['course']
      });
      
      if (!student) {
        throw new NotFoundError('Student', studentId);
      }
      
      if (student.course.id !== courseId) {
        throw new ValidationError(
          `Student ${studentId} does not belong to course ${courseId}`,
          { studentId, courseId, actualCourseId: student.course.id }
        );
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that parents are associated with a student
 */
export function validateParentsAssociatedWithStudent() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { studentId, parentIds } = req.body;
      
      const studentRepo = AppDataSource.getRepository(Student);
      const student = await studentRepo.findOne({ 
        where: { id: studentId },
        relations: ['studentParents', 'studentParents.parent']
      });
      
      if (!student) {
        throw new NotFoundError('Student', studentId);
      }
      
      // Get IDs of parents associated with this student
      const associatedParentIds = student.studentParents.map((sp: StudentParent) => sp.parentId);
      
      // Check if all provided parent IDs are associated with the student
      const notAssociatedIds: string[] = [];
      
      for (const parentId of parentIds) {
        if (!associatedParentIds.includes(parentId)) {
          notAssociatedIds.push(parentId);
        }
      }
      
      if (notAssociatedIds.length > 0) {
        throw new ValidationError(
          `Parent(s) ${notAssociatedIds.join(', ')} are not associated with student ${studentId}`,
          { studentId, notAssociatedParentIds: notAssociatedIds }
        );
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Composite validation for notification creation
 * Validates all referential integrity constraints
 */
export function validateNotificationReferentialIntegrity() {
  return [
    validateSubjectExists('subjectId'),
    validateStudentExists('studentId'),
    validateCourseExists('courseId'),
    validateParentIdsExist(),
    validateSubjectBelongsToTeacher(),
    validateStudentBelongsToCourse(),
    validateParentsAssociatedWithStudent()
  ];
}
