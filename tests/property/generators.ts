import * as fc from 'fast-check';
import { Role } from '../../src/models/User';

/**
 * Data generators for property-based testing
 * 
 * These generators create realistic test data that matches the domain models
 * and can be reused across all property-based tests.
 */

/**
 * Generates valid user data with username, password, role, and fullName
 * 
 * - Username: 3-20 characters, alphanumeric with unique timestamp
 * - Password: 8-30 characters
 * - Role: TEACHER or PARENT
 * - FullName: 5-50 characters, letters and spaces only
 */
export const arbitraryValidUser = () => fc.record({
  username: fc.string({ minLength: 3, maxLength: 20 })
    .map(s => `user_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`),
  password: fc.string({ minLength: 8, maxLength: 30 }),
  role: fc.constantFrom(Role.TEACHER, Role.PARENT),
  fullName: fc.string({ minLength: 5, maxLength: 50 })
    .map(s => s.replace(/[^a-zA-Z\s]/g, 'A').trim() || 'Default Name'),
  email: fc.emailAddress()
    .map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`)
});

/**
 * Generates notification content strings
 * 
 * - Length: 10-1000 characters
 * - Contains readable text
 */
export const arbitraryNotificationContent = () => 
  fc.string({ minLength: 10, maxLength: 1000 })
    .map(s => s.trim() || 'Default notification content');

/**
 * Generates valid dates within a reasonable range
 * 
 * - Range: 2020-01-01 to 2030-12-31
 * - Useful for testing date-based operations
 */
export const arbitraryDate = () => 
  fc.date({ 
    min: new Date('2020-01-01'), 
    max: new Date('2030-12-31') 
  });

/**
 * Generates a list of parent users
 * 
 * - Count: 1-5 parents
 * - Each parent has valid user data with PARENT role
 */
export const arbitraryParentList = () => 
  fc.array(
    fc.record({
      username: fc.string({ minLength: 3, maxLength: 20 })
        .map(s => `parent_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`),
      password: fc.string({ minLength: 8, maxLength: 30 }),
      role: fc.constant(Role.PARENT),
      fullName: fc.string({ minLength: 5, maxLength: 50 })
        .map(s => s.replace(/[^a-zA-Z\s]/g, 'A').trim() || 'Default Parent Name'),
      email: fc.emailAddress()
        .map(e => `parent_${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`)
    }),
    { minLength: 1, maxLength: 5 }
  );

/**
 * Generates valid month and year combinations
 * 
 * - Month: 1-12
 * - Year: 2020-2030
 */
export const arbitraryMonthYear = () => fc.record({
  year: fc.integer({ min: 2020, max: 2030 }),
  month: fc.integer({ min: 1, max: 12 })
});

/**
 * Generates valid student data
 * 
 * - ID: UUID format
 * - FullName: 5-50 characters
 * - CourseId: UUID format (will need to reference existing course)
 */
export const arbitraryStudent = () => fc.record({
  id: fc.uuid(),
  fullName: fc.string({ minLength: 5, maxLength: 50 })
    .map(s => s.replace(/[^a-zA-Z\s]/g, 'A').trim() || 'Default Student Name'),
  courseId: fc.uuid()
});

/**
 * Generates valid teacher data
 * 
 * - ID: UUID format
 * - Username: 3-20 characters, unique
 * - Password: 8-30 characters
 * - FullName: 5-50 characters
 * - Email: Valid email format, unique
 */
export const arbitraryTeacher = () => fc.record({
  id: fc.uuid(),
  username: fc.string({ minLength: 3, maxLength: 20 })
    .map(s => `teacher_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`),
  password: fc.string({ minLength: 8, maxLength: 30 }),
  fullName: fc.string({ minLength: 5, maxLength: 50 })
    .map(s => s.replace(/[^a-zA-Z\s]/g, 'A').trim() || 'Default Teacher Name'),
  email: fc.emailAddress()
    .map(e => `teacher_${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`)
});

/**
 * Generates valid subject data
 * 
 * - ID: UUID format
 * - Name: 3-50 characters (subject name like "Mathematics", "History")
 * - TeacherId: UUID format (will need to reference existing teacher)
 */
export const arbitrarySubject = () => fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 3, maxLength: 50 })
    .map(s => s.replace(/[^a-zA-Z\s]/g, 'A').trim() || 'Default Subject'),
  teacherId: fc.uuid()
});

/**
 * Generates valid course data
 * 
 * - ID: UUID format
 * - Name: 3-50 characters (course name like "7th Grade A")
 * - Grade: 1-12 or string representation
 * - Section: A-Z or string representation
 */
export const arbitraryCourse = () => fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 3, maxLength: 50 })
    .map(s => s.replace(/[^a-zA-Z0-9\s]/g, 'A').trim() || 'Default Course'),
  grade: fc.oneof(
    fc.integer({ min: 1, max: 12 }).map(n => n.toString()),
    fc.constantFrom('1st', '2nd', '3rd', '7th', '8th', '9th', '10th', '11th', '12th')
  ),
  section: fc.oneof(
    fc.constantFrom('A', 'B', 'C', 'D', 'E'),
    fc.string({ minLength: 1, maxLength: 10 })
      .map(s => s.replace(/[^a-zA-Z]/g, 'A').substring(0, 1) || 'A')
  )
});

/**
 * Generates a relationship type for student-parent associations
 */
export const arbitraryRelationshipType = () => 
  fc.constantFrom('FATHER', 'MOTHER', 'LEGAL_GUARDIAN', 'OTHER');
