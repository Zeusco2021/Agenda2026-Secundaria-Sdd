import { Router, Request, Response } from 'express';
import { AcademicService } from '../modules/academic/academic.service';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '../models/User';
import { validateUUIDParam } from '../middleware/validation.middleware';
import { 
  validateStudentExists,
  validateSubjectExists,
  validateCourseExists
} from '../middleware/referential-integrity.middleware';
import {
  authorizeTeacherSelf
} from '../middleware/authorization.middleware';
import { authorizeStudentAccess } from '../middleware/authorization.middleware.helper';

const router = Router();
const academicService = new AcademicService();

/**
 * GET /api/students/:studentId
 * Get student information with parents
 * Requires authentication
 * Teachers can access students they teach, parents can access their children
 */
router.get(
  '/students/:studentId', 
  authenticate, 
  validateUUIDParam('studentId'),
  validateStudentExists('studentId'),
  authorizeStudentAccess(),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { studentId } = req.params;

      // Student existence and authorization already validated by middleware
      const student = await academicService.getStudent(studentId);

      res.json(student);
    } catch (error) {
      throw error;
    }
  }
);

/**
 * GET /api/students/:studentId/parents
 * Get parents of a student
 * Requires authentication
 * Teachers can access students they teach, parents can access their children
 */
router.get(
  '/students/:studentId/parents', 
  authenticate, 
  validateUUIDParam('studentId'),
  validateStudentExists('studentId'),
  authorizeStudentAccess(),
  async (req: Request, res: Response) => {
    try {
      const { studentId } = req.params;

      const parents = await academicService.getParentsByStudent(studentId);

      res.json(parents);
    } catch (error) {
      throw error;
    }
  }
);

/**
 * GET /api/teachers/:teacherId/subjects
 * Get subjects taught by a teacher
 * Requires authentication as TEACHER
 * Teachers can only access their own subjects
 */
router.get(
  '/teachers/:teacherId/subjects', 
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('teacherId'),
  authorizeTeacherSelf(),
  async (req: Request, res: Response) => {
    try {
      const { teacherId } = req.params;

      const subjects = await academicService.getSubjectsByTeacher(teacherId);

      res.json(subjects);
    } catch (error) {
      throw error;
    }
  }
);

/**
 * GET /api/teachers/:teacherId/students
 * Get students of a teacher with optional filters
 * Query parameters:
 *   - subjectId: Filter by subject
 *   - courseId: Filter by course
 * Requires authentication as TEACHER
 * Teachers can only access their own students
 */
router.get(
  '/teachers/:teacherId/students', 
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('teacherId'),
  authorizeTeacherSelf(),
  async (req: Request, res: Response) => {
    try {
      const { teacherId } = req.params;
      const { subjectId, courseId } = req.query;

      const students = await academicService.getStudentsByTeacher(
        teacherId,
        subjectId as string | undefined,
        courseId as string | undefined
      );

      res.json(students);
    } catch (error) {
      throw error;
    }
  }
);

/**
 * GET /api/subjects/:subjectId
 * Get subject information with courses
 * Requires authentication
 */
router.get(
  '/subjects/:subjectId', 
  authenticate, 
  validateUUIDParam('subjectId'),
  validateSubjectExists('subjectId'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { subjectId } = req.params;

      // Subject existence already validated by middleware
      const subject = await academicService.getSubject(subjectId);

      res.json(subject);
    } catch (error) {
      throw error;
    }
  }
);

/**
 * GET /api/courses/:courseId
 * Get course information
 * Requires authentication
 */
router.get(
  '/courses/:courseId', 
  authenticate, 
  validateUUIDParam('courseId'),
  validateCourseExists('courseId'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { courseId } = req.params;

      // Course existence already validated by middleware
      const course = await academicService.getCourse(courseId);

      res.json(course);
    } catch (error) {
      throw error;
    }
  }
);

export default router;
