import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../../src/config/database';
import { Role } from '../../src/models/User';
import { Subject } from '../../src/models/Subject';
import { SubjectCourse } from '../../src/models/SubjectCourse';
import { StudentParent } from '../../src/models/StudentParent';
import { Notification } from '../../src/models/Notification';
import { ReadConfirmation } from '../../src/models/ReadConfirmation';
import { Student } from '../../src/models/Student';
import {
  authorizeTeacherSelf,
  authorizeParentSelf,
  authorizeTeacherSubject,
  authorizeTeacherStudent,
  authorizeParentNotification,
  authorizeTeacherNotification,
  authorizeParentStudent
} from '../../src/middleware/authorization.middleware';
import { authorizeStudentAccess } from '../../src/middleware/authorization.middleware.helper';

describe('Authorization Middleware', () => {
  let mockRequest: any;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    
    mockRequest = {
      params: {},
      body: {},
      user: undefined,
      path: '/test'
    };
    
    mockResponse = {
      status: statusMock,
      json: jsonMock
    };
    
    nextFunction = jest.fn();
  });

  describe('authorizeTeacherSelf', () => {
    it('should allow teacher to access their own resources', () => {
      mockRequest.params = { teacherId: 'teacher-123' };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      const middleware = authorizeTeacherSelf();
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should deny teacher accessing another teacher resources', () => {
      mockRequest.params = { teacherId: 'teacher-456' };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      const middleware = authorizeTeacherSelf();
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only access your own resources'
          })
        })
      );
    });

    it('should deny parent accessing teacher resources', () => {
      mockRequest.params = { teacherId: 'teacher-123' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      const middleware = authorizeTeacherSelf();
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'Only teachers can access teacher resources'
          })
        })
      );
    });

    it('should deny unauthenticated access', () => {
      mockRequest.params = { teacherId: 'teacher-123' };
      mockRequest.user = undefined;

      const middleware = authorizeTeacherSelf();
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'NOT_AUTHENTICATED'
          })
        })
      );
    });
  });

  describe('authorizeParentSelf', () => {
    it('should allow parent to access their own resources', () => {
      mockRequest.params = { parentId: 'parent-123' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      const middleware = authorizeParentSelf();
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should deny parent accessing another parent resources', () => {
      mockRequest.params = { parentId: 'parent-456' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      const middleware = authorizeParentSelf();
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only access your own resources'
          })
        })
      );
    });

    it('should deny teacher accessing parent resources', () => {
      mockRequest.params = { parentId: 'parent-123' };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      const middleware = authorizeParentSelf();
      middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'Only parents can access parent resources'
          })
        })
      );
    });
  });

  describe('authorizeTeacherSubject', () => {
    let subjectRepository: any;

    beforeEach(() => {
      subjectRepository = {
        findOne: jest.fn()
      };
      jest.spyOn(AppDataSource, 'getRepository').mockReturnValue(subjectRepository);
    });

    it('should allow teacher to access their own subject', async () => {
      mockRequest.body = { subjectId: 'subject-123' };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      subjectRepository.findOne.mockResolvedValue({
        id: 'subject-123',
        teacherId: 'teacher-123',
        name: 'Math'
      });

      const middleware = authorizeTeacherSubject();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should deny teacher accessing another teacher subject', async () => {
      mockRequest.body = { subjectId: 'subject-123' };
      mockRequest.user = {
        userId: 'teacher-456',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      subjectRepository.findOne.mockResolvedValue({
        id: 'subject-123',
        teacherId: 'teacher-123',
        name: 'Math'
      });

      const middleware = authorizeTeacherSubject();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only access your own subjects'
          })
        })
      );
    });

    it('should return 404 if subject not found', async () => {
      mockRequest.body = { subjectId: 'subject-999' };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      subjectRepository.findOne.mockResolvedValue(null);

      const middleware = authorizeTeacherSubject();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'SUBJECT_NOT_FOUND'
          })
        })
      );
    });
  });

  describe('authorizeTeacherStudent', () => {
    let subjectRepository: any;
    let subjectCourseRepository: any;

    beforeEach(() => {
      subjectRepository = {
        findOne: jest.fn()
      };
      subjectCourseRepository = {
        findOne: jest.fn()
      };
      jest.spyOn(AppDataSource, 'getRepository').mockImplementation((entity: any) => {
        if (entity === Subject) return subjectRepository;
        if (entity === SubjectCourse) return subjectCourseRepository;
        return {} as any;
      });
    });

    it('should allow teacher to send notification about their student', async () => {
      mockRequest.body = {
        subjectId: 'subject-123',
        studentId: 'student-123',
        courseId: 'course-123'
      };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      subjectRepository.findOne.mockResolvedValue({
        id: 'subject-123',
        teacherId: 'teacher-123',
        name: 'Math'
      });

      subjectCourseRepository.findOne.mockResolvedValue({
        subjectId: 'subject-123',
        courseId: 'course-123'
      });

      const middleware = authorizeTeacherStudent();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should deny teacher sending notification for subject they do not teach', async () => {
      mockRequest.body = {
        subjectId: 'subject-123',
        studentId: 'student-123',
        courseId: 'course-123'
      };
      mockRequest.user = {
        userId: 'teacher-456',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      subjectRepository.findOne.mockResolvedValue({
        id: 'subject-123',
        teacherId: 'teacher-123',
        name: 'Math'
      });

      const middleware = authorizeTeacherStudent();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only send notifications for your own subjects'
          })
        })
      );
    });

    it('should deny teacher sending notification for course they do not teach', async () => {
      mockRequest.body = {
        subjectId: 'subject-123',
        studentId: 'student-123',
        courseId: 'course-456'
      };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      subjectRepository.findOne.mockResolvedValue({
        id: 'subject-123',
        teacherId: 'teacher-123',
        name: 'Math'
      });

      subjectCourseRepository.findOne.mockResolvedValue(null);

      const middleware = authorizeTeacherStudent();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You do not teach this subject in this course'
          })
        })
      );
    });
  });

  describe('authorizeParentNotification', () => {
    let readConfirmationRepository: any;

    beforeEach(() => {
      readConfirmationRepository = {
        findOne: jest.fn()
      };
      jest.spyOn(AppDataSource, 'getRepository').mockReturnValue(readConfirmationRepository);
    });

    it('should allow parent to confirm their own notification', async () => {
      mockRequest.params = { notificationId: 'notification-123' };
      mockRequest.body = { parentId: 'parent-123' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      readConfirmationRepository.findOne.mockResolvedValue({
        notificationId: 'notification-123',
        parentId: 'parent-123'
      });

      const middleware = authorizeParentNotification();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should deny parent confirming another parent notification', async () => {
      mockRequest.params = { notificationId: 'notification-123' };
      mockRequest.body = { parentId: 'parent-456' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      const middleware = authorizeParentNotification();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only access your own notifications'
          })
        })
      );
    });

    it('should deny parent confirming notification they are not recipient of', async () => {
      mockRequest.params = { notificationId: 'notification-123' };
      mockRequest.body = { parentId: 'parent-123' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      readConfirmationRepository.findOne.mockResolvedValue(null);

      const middleware = authorizeParentNotification();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You are not a recipient of this notification'
          })
        })
      );
    });
  });

  describe('authorizeTeacherNotification', () => {
    let notificationRepository: any;

    beforeEach(() => {
      notificationRepository = {
        findOne: jest.fn()
      };
      jest.spyOn(AppDataSource, 'getRepository').mockReturnValue(notificationRepository);
    });

    it('should allow teacher to access their own notification', async () => {
      mockRequest.params = { notificationId: 'notification-123' };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      notificationRepository.findOne.mockResolvedValue({
        id: 'notification-123',
        teacherId: 'teacher-123'
      });

      const middleware = authorizeTeacherNotification();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should deny teacher accessing another teacher notification', async () => {
      mockRequest.params = { notificationId: 'notification-123' };
      mockRequest.user = {
        userId: 'teacher-456',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      notificationRepository.findOne.mockResolvedValue({
        id: 'notification-123',
        teacherId: 'teacher-123'
      });

      const middleware = authorizeTeacherNotification();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only access your own notifications'
          })
        })
      );
    });

    it('should return 404 if notification not found', async () => {
      mockRequest.params = { notificationId: 'notification-999' };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      notificationRepository.findOne.mockResolvedValue(null);

      const middleware = authorizeTeacherNotification();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'NOTIFICATION_NOT_FOUND'
          })
        })
      );
    });
  });

  describe('authorizeParentStudent', () => {
    let studentParentRepository: any;

    beforeEach(() => {
      studentParentRepository = {
        findOne: jest.fn()
      };
      jest.spyOn(AppDataSource, 'getRepository').mockReturnValue(studentParentRepository);
    });

    it('should allow parent to access their own child', async () => {
      mockRequest.params = { studentId: 'student-123' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      studentParentRepository.findOne.mockResolvedValue({
        studentId: 'student-123',
        parentId: 'parent-123'
      });

      const middleware = authorizeParentStudent();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should deny parent accessing another parent child', async () => {
      mockRequest.params = { studentId: 'student-456' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      studentParentRepository.findOne.mockResolvedValue(null);

      const middleware = authorizeParentStudent();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only access information about your own children'
          })
        })
      );
    });
  });

  describe('authorizeStudentAccess', () => {
    let studentParentRepository: any;
    let studentRepository: any;
    let subjectCourseRepository: any;

    beforeEach(() => {
      studentParentRepository = {
        findOne: jest.fn()
      };
      studentRepository = {
        findOne: jest.fn()
      };
      subjectCourseRepository = {
        find: jest.fn()
      };
      jest.spyOn(AppDataSource, 'getRepository').mockImplementation((entity: any) => {
        if (entity === StudentParent) return studentParentRepository;
        if (entity === Student) return studentRepository;
        if (entity === SubjectCourse) return subjectCourseRepository;
        return {} as any;
      });
    });

    it('should allow parent to access their child', async () => {
      mockRequest.params = { studentId: 'student-123' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      studentParentRepository.findOne.mockResolvedValue({
        studentId: 'student-123',
        parentId: 'parent-123'
      });

      const middleware = authorizeStudentAccess();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should allow teacher to access student they teach', async () => {
      mockRequest.params = { studentId: 'student-123' };
      mockRequest.user = {
        userId: 'teacher-123',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      studentRepository.findOne.mockResolvedValue({
        id: 'student-123',
        courseId: 'course-123'
      });

      subjectCourseRepository.find.mockResolvedValue([
        {
          courseId: 'course-123',
          subject: { teacherId: 'teacher-123' }
        }
      ]);

      const middleware = authorizeStudentAccess();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should deny teacher accessing student they do not teach', async () => {
      mockRequest.params = { studentId: 'student-123' };
      mockRequest.user = {
        userId: 'teacher-456',
        username: 'teacher',
        role: Role.TEACHER,
        fullName: 'Teacher Name'
      };

      studentRepository.findOne.mockResolvedValue({
        id: 'student-123',
        courseId: 'course-123'
      });

      subjectCourseRepository.find.mockResolvedValue([
        {
          courseId: 'course-123',
          subject: { teacherId: 'teacher-123' }
        }
      ]);

      const middleware = authorizeStudentAccess();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only access students you teach'
          })
        })
      );
    });

    it('should deny parent accessing another parent child', async () => {
      mockRequest.params = { studentId: 'student-456' };
      mockRequest.user = {
        userId: 'parent-123',
        username: 'parent',
        role: Role.PARENT,
        fullName: 'Parent Name'
      };

      studentParentRepository.findOne.mockResolvedValue(null);

      const middleware = authorizeStudentAccess();
      await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(nextFunction).not.toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'FORBIDDEN',
            message: 'You can only access information about your own children'
          })
        })
      );
    });
  });
});
