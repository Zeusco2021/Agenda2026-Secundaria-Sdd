import * as fc from 'fast-check';
import {
  arbitraryValidUser,
  arbitraryNotificationContent,
  arbitraryDate,
  arbitraryParentList,
  arbitraryMonthYear,
  arbitraryStudent,
  arbitraryTeacher,
  arbitrarySubject,
  arbitraryCourse,
  arbitraryRelationshipType
} from './generators';
import { Role } from '../../src/models/User';

/**
 * Tests for data generators
 * 
 * These tests verify that generators produce valid data that meets
 * the constraints defined in the design document.
 */
describe('Data Generators - Validation Tests', () => {
  
  test('arbitraryValidUser generates valid user data', () => {
    fc.assert(
      fc.property(
        arbitraryValidUser(),
        (user) => {
          // Username should be 3-20 characters (plus prefix and suffix)
          expect(user.username).toBeDefined();
          expect(user.username.length).toBeGreaterThanOrEqual(3);
          
          // Password should be 8-30 characters
          expect(user.password).toBeDefined();
          expect(user.password.length).toBeGreaterThanOrEqual(8);
          expect(user.password.length).toBeLessThanOrEqual(30);
          
          // Role should be TEACHER or PARENT
          expect([Role.TEACHER, Role.PARENT]).toContain(user.role);
          
          // FullName should be 5-50 characters
          expect(user.fullName).toBeDefined();
          expect(user.fullName.length).toBeGreaterThanOrEqual(5);
          expect(user.fullName.length).toBeLessThanOrEqual(50);
          
          // Email should be defined
          expect(user.email).toBeDefined();
          expect(user.email).toContain('@');
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitraryNotificationContent generates valid content', () => {
    fc.assert(
      fc.property(
        arbitraryNotificationContent(),
        (content) => {
          // Content should be 10-1000 characters
          expect(content).toBeDefined();
          expect(content.length).toBeGreaterThanOrEqual(10);
          expect(content.length).toBeLessThanOrEqual(1000);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitraryDate generates dates in valid range', () => {
    fc.assert(
      fc.property(
        arbitraryDate(),
        (date) => {
          // Date should be between 2020-01-01 and 2030-12-31
          const minDate = new Date('2020-01-01');
          const maxDate = new Date('2030-12-31');
          
          expect(date).toBeInstanceOf(Date);
          expect(date.getTime()).toBeGreaterThanOrEqual(minDate.getTime());
          expect(date.getTime()).toBeLessThanOrEqual(maxDate.getTime());
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitraryParentList generates 1-5 parents', () => {
    fc.assert(
      fc.property(
        arbitraryParentList(),
        (parents) => {
          // Should have 1-5 parents
          expect(parents.length).toBeGreaterThanOrEqual(1);
          expect(parents.length).toBeLessThanOrEqual(5);
          
          // Each parent should have PARENT role
          parents.forEach(parent => {
            expect(parent.role).toBe(Role.PARENT);
            expect(parent.username).toBeDefined();
            expect(parent.password.length).toBeGreaterThanOrEqual(8);
            expect(parent.fullName.length).toBeGreaterThanOrEqual(5);
            expect(parent.email).toContain('@');
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitraryMonthYear generates valid month and year', () => {
    fc.assert(
      fc.property(
        arbitraryMonthYear(),
        (monthYear) => {
          // Month should be 1-12
          expect(monthYear.month).toBeGreaterThanOrEqual(1);
          expect(monthYear.month).toBeLessThanOrEqual(12);
          
          // Year should be 2020-2030
          expect(monthYear.year).toBeGreaterThanOrEqual(2020);
          expect(monthYear.year).toBeLessThanOrEqual(2030);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitraryStudent generates valid student data', () => {
    fc.assert(
      fc.property(
        arbitraryStudent(),
        (student) => {
          // ID should be UUID format
          expect(student.id).toBeDefined();
          expect(student.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
          
          // FullName should be 5-50 characters
          expect(student.fullName).toBeDefined();
          expect(student.fullName.length).toBeGreaterThanOrEqual(5);
          expect(student.fullName.length).toBeLessThanOrEqual(50);
          
          // CourseId should be UUID format
          expect(student.courseId).toBeDefined();
          expect(student.courseId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitraryTeacher generates valid teacher data', () => {
    fc.assert(
      fc.property(
        arbitraryTeacher(),
        (teacher) => {
          // ID should be UUID format
          expect(teacher.id).toBeDefined();
          expect(teacher.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
          
          // Username should be defined
          expect(teacher.username).toBeDefined();
          expect(teacher.username).toContain('teacher_');
          
          // Password should be 8-30 characters
          expect(teacher.password.length).toBeGreaterThanOrEqual(8);
          expect(teacher.password.length).toBeLessThanOrEqual(30);
          
          // FullName should be 5-50 characters
          expect(teacher.fullName.length).toBeGreaterThanOrEqual(5);
          expect(teacher.fullName.length).toBeLessThanOrEqual(50);
          
          // Email should contain teacher prefix
          expect(teacher.email).toContain('teacher_');
          expect(teacher.email).toContain('@');
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitrarySubject generates valid subject data', () => {
    fc.assert(
      fc.property(
        arbitrarySubject(),
        (subject) => {
          // ID should be UUID format
          expect(subject.id).toBeDefined();
          expect(subject.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
          
          // Name should be 3-50 characters
          expect(subject.name).toBeDefined();
          expect(subject.name.length).toBeGreaterThanOrEqual(3);
          expect(subject.name.length).toBeLessThanOrEqual(50);
          
          // TeacherId should be UUID format
          expect(subject.teacherId).toBeDefined();
          expect(subject.teacherId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitraryCourse generates valid course data', () => {
    fc.assert(
      fc.property(
        arbitraryCourse(),
        (course) => {
          // ID should be UUID format
          expect(course.id).toBeDefined();
          expect(course.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
          
          // Name should be 3-50 characters
          expect(course.name).toBeDefined();
          expect(course.name.length).toBeGreaterThanOrEqual(3);
          expect(course.name.length).toBeLessThanOrEqual(50);
          
          // Grade should be defined
          expect(course.grade).toBeDefined();
          
          // Section should be defined
          expect(course.section).toBeDefined();
          expect(course.section.length).toBeGreaterThanOrEqual(1);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('arbitraryRelationshipType generates valid relationship types', () => {
    fc.assert(
      fc.property(
        arbitraryRelationshipType(),
        (relationshipType) => {
          // Should be one of the valid relationship types
          expect(['FATHER', 'MOTHER', 'LEGAL_GUARDIAN', 'OTHER']).toContain(relationshipType);
        }
      ),
      { numRuns: 100 }
    );
  });
});
