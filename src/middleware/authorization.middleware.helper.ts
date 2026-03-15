import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/database';
import { Role } from '../models/User';
import { SubjectCourse } from '../models/SubjectCourse';
import { StudentParent } from '../models/StudentParent';
import { Student } from '../models/Student';

/**
 * Helper middleware to authorize student access for both teachers and parents
 * Teachers can access students they teach, parents can access their children
 */
export const authorizeStudentAccess = () => {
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

      if (req.user.role === Role.PARENT) {
        // Parents can only access their own children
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
      } else if (req.user.role === Role.TEACHER) {
        // Teachers can access students they teach
        const studentRepository = AppDataSource.getRepository(Student);
        const student = await studentRepository.findOne({
          where: { id: studentId }
        });

        if (!student) {
          res.status(404).json({
            error: {
              code: 'STUDENT_NOT_FOUND',
              message: 'Student not found',
              timestamp: new Date().toISOString(),
              path: req.path
            }
          });
          return;
        }

        // Check if teacher teaches any subject in the student's course
        const subjectCourseRepository = AppDataSource.getRepository(SubjectCourse);
        const subjectCourses = await subjectCourseRepository.find({
          where: { courseId: student.courseId },
          relations: ['subject']
        });

        const teachesStudent = subjectCourses.some(
          sc => sc.subject.teacherId === req.user!.userId
        );

        if (!teachesStudent) {
          res.status(403).json({
            error: {
              code: 'FORBIDDEN',
              message: 'You can only access students you teach',
              timestamp: new Date().toISOString(),
              path: req.path
            }
          });
          return;
        }
      } else {
        res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Invalid role for accessing student information',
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
      return;
    }
  };
};
