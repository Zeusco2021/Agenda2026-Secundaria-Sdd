import * as fc from 'fast-check';
import { AcademicService } from '../../src/modules/academic/academic.service';
import { AppDataSource } from '../../src/config/database';
import { Student } from '../../src/models/Student';
import { Parent } from '../../src/models/Parent';
import { Teacher } from '../../src/models/Teacher';
import { Subject } from '../../src/models/Subject';
import { Course } from '../../src/models/Course';
import { StudentParent, RelationshipType } from '../../src/models/StudentParent';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';

// Property-based tests for academic module
describe('Academic Module - Property Tests', () => {
  let academicService: AcademicService;

  beforeAll(async () => {
    // Initialize database connection
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    academicService = new AcademicService();
  });

  afterAll(async () => {
    // Close database connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  beforeEach(async () => {
    // Clean up database before each test - order matters due to foreign keys
    // Use query builder to delete all records
    await AppDataSource.createQueryBuilder().delete().from('ReadConfirmation').execute();
    await AppDataSource.createQueryBuilder().delete().from('Notification').execute();
    await AppDataSource.createQueryBuilder().delete().from('StudentParent').execute();
    await AppDataSource.createQueryBuilder().delete().from('SubjectCourse').execute();
    await AppDataSource.createQueryBuilder().delete().from('Student').execute();
    await AppDataSource.createQueryBuilder().delete().from('Parent').execute();
    await AppDataSource.createQueryBuilder().delete().from('Subject').execute();
    await AppDataSource.createQueryBuilder().delete().from('Teacher').execute();
    await AppDataSource.createQueryBuilder().delete().from('Course').execute();
  });

  // Arbitrary generator for relationship types
  const arbitraryRelationshipType = () => fc.constantFrom(
    RelationshipType.FATHER,
    RelationshipType.MOTHER,
    RelationshipType.LEGAL_GUARDIAN,
    RelationshipType.OTHER
  );

  // Arbitrary generator for parent data
  const arbitraryParent = () => fc.record({
    fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
    email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`),
    username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `parent_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`),
    phone: fc.option(fc.string({ minLength: 10, maxLength: 15 }).map(s => s.replace(/[^0-9]/g, '1')), { nil: null })
  });

  // Arbitrary generator for course data
  const arbitraryCourse = () => fc.record({
    name: fc.string({ minLength: 5, maxLength: 50 }).map(s => `Course ${s.replace(/[^a-zA-Z0-9\s]/g, 'A')}`),
    grade: fc.constantFrom('1', '2', '3', '4', '5', '6'),
    section: fc.constantFrom('A', 'B', 'C', 'D')
  });

  // Arbitrary generator for student data with parents
  const arbitraryStudentWithParents = () => fc.record({
    studentName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
    course: arbitraryCourse(),
    parents: fc.array(
      fc.record({
        parentData: arbitraryParent(),
        relationshipType: arbitraryRelationshipType()
      }),
      { minLength: 1, maxLength: 4 } // 1 to 4 parents per student
    )
  });

  /**
   * **Validates: Requirements 6.1, 6.2, 6.3**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 14: Round-trip de entidades académicas preserva datos
   * 
   * Property: For ANY academic entity (student, parent, subject, course, teacher), after creating it
   * and retrieving it, all fields specified in the creation must be present and identical in the retrieval.
   */
  test('Property 14: Round-trip de entidades académicas preserva datos', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Test round-trip for Course entity
    await fc.assert(
      fc.asyncProperty(
        arbitraryCourse(),
        async (courseData) => {
          const courseRepo = AppDataSource.getRepository(Course);
          let courseId: string | null = null;

          try {
            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: courseData.name,
              grade: courseData.grade,
              section: courseData.section
            });
            await courseRepo.save(course);

            // Retrieve course
            const retrievedCourse = await academicService.getCourse(courseId);

            // Verify all fields are preserved
            expect(retrievedCourse).not.toBeNull();
            expect(retrievedCourse!.id).toBe(courseId);
            expect(retrievedCourse!.name).toBe(courseData.name);
            expect(retrievedCourse!.grade).toBe(courseData.grade);
            expect(retrievedCourse!.section).toBe(courseData.section);
          } finally {
            if (courseId) {
              await courseRepo.delete(courseId);
            }
          }
        }
      ),
      { numRuns: 20 }
    );

    // Test round-trip for Parent entity
    await fc.assert(
      fc.asyncProperty(
        arbitraryParent(),
        async (parentData) => {
          const parentRepo = AppDataSource.getRepository(Parent);
          let parentId: string | null = null;

          try {
            // Create parent
            parentId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const parent = parentRepo.create({
              id: parentId,
              fullName: parentData.fullName,
              email: parentData.email,
              username: parentData.username,
              passwordHash: passwordHash,
              phone: parentData.phone
            });
            await parentRepo.save(parent);

            // Retrieve parent
            const retrievedParent = await academicService.getParent(parentId);

            // Verify all fields are preserved
            expect(retrievedParent).not.toBeNull();
            expect(retrievedParent!.id).toBe(parentId);
            expect(retrievedParent!.fullName).toBe(parentData.fullName);
            expect(retrievedParent!.email).toBe(parentData.email);
            
            if (parentData.phone) {
              expect(retrievedParent!.phone).toBe(parentData.phone);
            } else {
              expect(retrievedParent!.phone).toBeUndefined();
            }
          } finally {
            if (parentId) {
              await parentRepo.delete(parentId);
            }
          }
        }
      ),
      { numRuns: 20 }
    );

    // Test round-trip for Student entity
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          studentName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
          course: arbitraryCourse()
        }),
        async (testData) => {
          const courseRepo = AppDataSource.getRepository(Course);
          const studentRepo = AppDataSource.getRepository(Student);
          let courseId: string | null = null;
          let studentId: string | null = null;

          try {
            // Create course first
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: testData.course.name,
              grade: testData.course.grade,
              section: testData.course.section
            });
            await courseRepo.save(course);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: testData.studentName,
              courseId: courseId
            });
            await studentRepo.save(student);

            // Retrieve student
            const retrievedStudent = await academicService.getStudent(studentId);

            // Verify all fields are preserved
            expect(retrievedStudent).not.toBeNull();
            expect(retrievedStudent!.id).toBe(studentId);
            expect(retrievedStudent!.fullName).toBe(testData.studentName);
            expect(retrievedStudent!.courseId).toBe(courseId);
            expect(retrievedStudent!.courseName).toBe(testData.course.name);
          } finally {
            if (studentId) {
              await studentRepo.delete(studentId);
            }
            if (courseId) {
              await courseRepo.delete(courseId);
            }
          }
        }
      ),
      { numRuns: 20 }
    );

    // Test round-trip for Teacher entity
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
          email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`),
          username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `teacher_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`)
        }),
        async (teacherData) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          let teacherId: string | null = null;

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: teacherData.fullName,
              email: teacherData.email,
              username: teacherData.username,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Retrieve teacher
            const retrievedTeacher = await academicService.getTeacher(teacherId);

            // Verify all fields are preserved
            expect(retrievedTeacher).not.toBeNull();
            expect(retrievedTeacher!.id).toBe(teacherId);
            expect(retrievedTeacher!.fullName).toBe(teacherData.fullName);
            expect(retrievedTeacher!.email).toBe(teacherData.email);
            expect(retrievedTeacher!.subjects).toEqual([]); // New teacher has no subjects yet
          } finally {
            if (teacherId) {
              await teacherRepo.delete(teacherId);
            }
          }
        }
      ),
      { numRuns: 20 }
    );

    // Test round-trip for Subject entity
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          subjectName: fc.string({ minLength: 5, maxLength: 50 }).map(s => `Subject ${s.replace(/[^a-zA-Z0-9\s]/g, 'A')}`),
          teacher: fc.record({
            fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
            email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`),
            username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `teacher_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`)
          })
        }),
        async (testData) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const subjectRepo = AppDataSource.getRepository(Subject);
          let teacherId: string | null = null;
          let subjectId: string | null = null;

          try {
            // Create teacher first
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: testData.teacher.fullName,
              email: testData.teacher.email,
              username: testData.teacher.username,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: testData.subjectName,
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Retrieve subject
            const retrievedSubject = await academicService.getSubject(subjectId);

            // Verify all fields are preserved
            expect(retrievedSubject).not.toBeNull();
            expect(retrievedSubject!.id).toBe(subjectId);
            expect(retrievedSubject!.name).toBe(testData.subjectName);
            expect(retrievedSubject!.teacherId).toBe(teacherId);
            expect(retrievedSubject!.teacherName).toBe(testData.teacher.fullName);
            expect(retrievedSubject!.courses).toEqual([]); // New subject has no courses yet
          } finally {
            if (subjectId) {
              await subjectRepo.delete(subjectId);
            }
            if (teacherId) {
              await teacherRepo.delete(teacherId);
            }
          }
        }
      ),
      { numRuns: 20 }
    );
  }, 60000); // 60 second timeout for this test

  /**
   * **Validates: Requirements 6.4, 9.4**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 15: Asociaciones estudiante-padres se mantienen
   * 
   * Property: For ANY student associated with one or more parents, when querying the student,
   * all associated parents must appear in the list with their correct relationship types.
   */
  test('Property 15: Asociaciones estudiante-padres se mantienen', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    await fc.assert(
      fc.asyncProperty(
        arbitraryStudentWithParents(),
        async (testData) => {
          const courseRepo = AppDataSource.getRepository(Course);
          const studentRepo = AppDataSource.getRepository(Student);
          const parentRepo = AppDataSource.getRepository(Parent);
          const studentParentRepo = AppDataSource.getRepository(StudentParent);

          let courseId: string | null = null;
          let studentId: string | null = null;
          const parentIds: string[] = [];

          try {
            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: testData.course.name,
              grade: testData.course.grade,
              section: testData.course.section
            });
            await courseRepo.save(course);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: testData.studentName,
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create parents and associations
            const expectedParents: Array<{
              id: string;
              fullName: string;
              relationshipType: RelationshipType;
              email: string;
              phone?: string;
            }> = [];

            for (const parentInfo of testData.parents) {
              const parentId = randomUUID();
              parentIds.push(parentId);

              const passwordHash = await bcrypt.hash('password123', 10);
              const parent = parentRepo.create({
                id: parentId,
                fullName: parentInfo.parentData.fullName,
                email: parentInfo.parentData.email,
                username: parentInfo.parentData.username,
                passwordHash: passwordHash,
                phone: parentInfo.parentData.phone
              });
              await parentRepo.save(parent);

              // Create student-parent association
              const studentParent = studentParentRepo.create({
                studentId: studentId,
                parentId: parentId,
                relationshipType: parentInfo.relationshipType
              });
              await studentParentRepo.save(studentParent);

              // Store expected parent data
              expectedParents.push({
                id: parentId,
                fullName: parentInfo.parentData.fullName,
                relationshipType: parentInfo.relationshipType,
                email: parentInfo.parentData.email,
                phone: parentInfo.parentData.phone || undefined
              });
            }

            // Query the student
            const retrievedStudent = await academicService.getStudent(studentId);

            // Verify student was retrieved
            expect(retrievedStudent).not.toBeNull();
            expect(retrievedStudent!.id).toBe(studentId);
            expect(retrievedStudent!.fullName).toBe(testData.studentName);

            // Verify all parents are present
            expect(retrievedStudent!.parents).toHaveLength(expectedParents.length);

            // Verify each parent with correct relationship type
            for (const expectedParent of expectedParents) {
              const foundParent = retrievedStudent!.parents.find(p => p.id === expectedParent.id);
              
              expect(foundParent).toBeDefined();
              expect(foundParent!.fullName).toBe(expectedParent.fullName);
              expect(foundParent!.relationshipType).toBe(expectedParent.relationshipType);
              expect(foundParent!.email).toBe(expectedParent.email);
              
              if (expectedParent.phone) {
                expect(foundParent!.phone).toBe(expectedParent.phone);
              }
            }

            // Verify no extra parents are returned
            const retrievedParentIds = retrievedStudent!.parents.map(p => p.id);
            expect(retrievedParentIds.sort()).toEqual(parentIds.sort());

          } finally {
            // Clean up for next iteration
            try {
              if (studentId) {
                await studentParentRepo.delete({ studentId });
                await studentRepo.delete(studentId);
              }
              for (const parentId of parentIds) {
                await parentRepo.delete(parentId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Validates: Requirements 6.5**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 16: Asociaciones estudiante-materias se mantienen
   * 
   * Property: For ANY student enrolled in one or more subjects (through their course), when querying
   * the student's subjects, all associated subjects must appear in the list.
   */
  test('Property 16: Asociaciones estudiante-materias se mantienen', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for subject data
    const arbitrarySubject = () => fc.record({
      name: fc.string({ minLength: 5, maxLength: 50 }).map(s => `Subject ${s.replace(/[^a-zA-Z0-9\s]/g, 'A')}`),
      teacher: fc.record({
        fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
        email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`),
        username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `teacher_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`)
      })
    });

    // Arbitrary generator for student with course and subjects
    const arbitraryStudentWithSubjects = () => fc.record({
      studentName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
      course: arbitraryCourse(),
      subjects: fc.array(
        arbitrarySubject(),
        { minLength: 1, maxLength: 5 } // 1 to 5 subjects per course
      )
    });

    await fc.assert(
      fc.asyncProperty(
        arbitraryStudentWithSubjects(),
        async (testData) => {
          const courseRepo = AppDataSource.getRepository(Course);
          const studentRepo = AppDataSource.getRepository(Student);
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const subjectCourseRepo = AppDataSource.getRepository('SubjectCourse');

          let courseId: string | null = null;
          let studentId: string | null = null;
          const teacherIds: string[] = [];
          const subjectIds: string[] = [];

          try {
            // Create course
            courseId = randomUUID();
            const course = courseRepo.create({
              id: courseId,
              name: testData.course.name,
              grade: testData.course.grade,
              section: testData.course.section
            });
            await courseRepo.save(course);

            // Create student
            studentId = randomUUID();
            const student = studentRepo.create({
              id: studentId,
              fullName: testData.studentName,
              courseId: courseId
            });
            await studentRepo.save(student);

            // Create subjects and associate with course
            const expectedSubjects: Array<{
              id: string;
              name: string;
              teacherId: string;
              teacherName: string;
            }> = [];

            for (const subjectData of testData.subjects) {
              // Create teacher for this subject
              const teacherId = randomUUID();
              teacherIds.push(teacherId);

              const passwordHash = await bcrypt.hash('password123', 10);
              const teacher = teacherRepo.create({
                id: teacherId,
                fullName: subjectData.teacher.fullName,
                email: subjectData.teacher.email,
                username: subjectData.teacher.username,
                passwordHash: passwordHash
              });
              await teacherRepo.save(teacher);

              // Create subject
              const subjectId = randomUUID();
              subjectIds.push(subjectId);

              const subject = subjectRepo.create({
                id: subjectId,
                name: subjectData.name,
                teacherId: teacherId
              });
              await subjectRepo.save(subject);

              // Associate subject with course
              await subjectCourseRepo.insert({
                subjectId: subjectId,
                courseId: courseId
              });

              // Store expected subject data
              expectedSubjects.push({
                id: subjectId,
                name: subjectData.name,
                teacherId: teacherId,
                teacherName: subjectData.teacher.fullName
              });
            }

            // Query the student's subjects
            const retrievedSubjects = await academicService.getSubjectsByStudent(studentId);

            // Verify all subjects are present
            expect(retrievedSubjects).toHaveLength(expectedSubjects.length);

            // Verify each subject with correct data
            for (const expectedSubject of expectedSubjects) {
              const foundSubject = retrievedSubjects.find((s: any) => s.id === expectedSubject.id);
              
              expect(foundSubject).toBeDefined();
              expect(foundSubject!.name).toBe(expectedSubject.name);
              expect(foundSubject!.teacherId).toBe(expectedSubject.teacherId);
              expect(foundSubject!.teacherName).toBe(expectedSubject.teacherName);
              
              // Verify the subject includes the student's course
              const courseInSubject = foundSubject!.courses.find((c: any) => c.id === courseId);
              expect(courseInSubject).toBeDefined();
              expect(courseInSubject!.name).toBe(testData.course.name);
              expect(courseInSubject!.grade).toBe(testData.course.grade);
              expect(courseInSubject!.section).toBe(testData.course.section);
            }

            // Verify no extra subjects are returned
            const retrievedSubjectIds = retrievedSubjects.map((s: any) => s.id);
            expect(retrievedSubjectIds.sort()).toEqual(subjectIds.sort());

          } finally {
            // Clean up for next iteration
            try {
              if (studentId) {
                await studentRepo.delete(studentId);
              }
              for (const subjectId of subjectIds) {
                await subjectCourseRepo.delete({ subjectId });
                await subjectRepo.delete(subjectId);
              }
              for (const teacherId of teacherIds) {
                await teacherRepo.delete(teacherId);
              }
              if (courseId) {
                await courseRepo.delete(courseId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 10.1**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 22: Maestros pueden tener múltiples materias
   * 
   * Property: For ANY teacher associated with multiple subjects, when querying the teacher's subjects,
   * all associated subjects must appear in the list returned.
   */
  test('Property 22: Maestros pueden tener múltiples materias', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for teacher with multiple subjects
    const arbitraryTeacherWithSubjects = () => fc.record({
      teacher: fc.record({
        fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
        email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`),
        username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `teacher_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`)
      }),
      subjects: fc.array(
        fc.record({
          name: fc.string({ minLength: 5, maxLength: 50 }).map(s => `Subject ${s.replace(/[^a-zA-Z0-9\s]/g, 'A')}`)
        }),
        { minLength: 2, maxLength: 6 } // 2 to 6 subjects per teacher (multiple subjects)
      )
    });

    await fc.assert(
      fc.asyncProperty(
        arbitraryTeacherWithSubjects(),
        async (testData) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const subjectRepo = AppDataSource.getRepository(Subject);

          let teacherId: string | null = null;
          const subjectIds: string[] = [];

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: testData.teacher.fullName,
              email: testData.teacher.email,
              username: testData.teacher.username,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create multiple subjects for this teacher
            const expectedSubjects: Array<{
              id: string;
              name: string;
              teacherId: string;
              teacherName: string;
            }> = [];

            for (const subjectData of testData.subjects) {
              const subjectId = randomUUID();
              subjectIds.push(subjectId);

              const subject = subjectRepo.create({
                id: subjectId,
                name: subjectData.name,
                teacherId: teacherId
              });
              await subjectRepo.save(subject);

              // Store expected subject data
              expectedSubjects.push({
                id: subjectId,
                name: subjectData.name,
                teacherId: teacherId,
                teacherName: testData.teacher.fullName
              });
            }

            // Query the teacher's subjects
            const retrievedSubjects = await academicService.getSubjectsByTeacher(teacherId);

            // Verify all subjects are present
            expect(retrievedSubjects).toHaveLength(expectedSubjects.length);

            // Verify each subject with correct data
            for (const expectedSubject of expectedSubjects) {
              const foundSubject = retrievedSubjects.find(s => s.id === expectedSubject.id);
              
              expect(foundSubject).toBeDefined();
              expect(foundSubject!.name).toBe(expectedSubject.name);
              expect(foundSubject!.teacherId).toBe(expectedSubject.teacherId);
              expect(foundSubject!.teacherName).toBe(expectedSubject.teacherName);
              expect(foundSubject!.courses).toEqual([]); // New subjects have no courses yet
            }

            // Verify no extra subjects are returned
            const retrievedSubjectIds = retrievedSubjects.map(s => s.id);
            expect(retrievedSubjectIds.sort()).toEqual(subjectIds.sort());

            // Verify that the teacher has multiple subjects (property requirement)
            expect(retrievedSubjects.length).toBeGreaterThanOrEqual(2);

          } finally {
            // Clean up for next iteration
            try {
              for (const subjectId of subjectIds) {
                await subjectRepo.delete(subjectId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 10.2**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 23: Materias pueden tener múltiples cursos
   * 
   * Property: For ANY subject associated with multiple courses, when querying the subject,
   * all associated courses must appear in the list returned.
   */
  test('Property 23: Materias pueden tener múltiples cursos', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for subject with multiple courses
    // Generate unique grade-section combinations using indices
    const arbitrarySubjectWithCourses = () => fc.record({
      subject: fc.record({
        name: fc.string({ minLength: 5, maxLength: 50 }).map(s => `Subject ${s.replace(/[^a-zA-Z0-9\s]/g, 'A')}`),
        teacher: fc.record({
          fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
          email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`),
          username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `teacher_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`)
        })
      }),
      numCourses: fc.integer({ min: 2, max: 5 }) // 2 to 5 courses per subject
    }).map(data => {
      // Generate unique courses based on numCourses
      const grades = ['1', '2', '3', '4', '5', '6'];
      const sections = ['A', 'B', 'C', 'D'];
      const courses = [];
      
      for (let i = 0; i < data.numCourses; i++) {
        const gradeIndex = i % grades.length;
        const sectionIndex = Math.floor(i / grades.length) % sections.length;
        courses.push({
          name: `Course ${grades[gradeIndex]}${sections[sectionIndex]}`,
          grade: grades[gradeIndex],
          section: sections[sectionIndex]
        });
      }
      
      return {
        subject: data.subject,
        courses
      };
    });

    await fc.assert(
      fc.asyncProperty(
        arbitrarySubjectWithCourses(),
        async (testData) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const courseRepo = AppDataSource.getRepository(Course);
          const subjectCourseRepo = AppDataSource.getRepository('SubjectCourse');

          let teacherId: string | null = null;
          let subjectId: string | null = null;
          const courseIds: string[] = [];

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: testData.subject.teacher.fullName,
              email: testData.subject.teacher.email,
              username: testData.subject.teacher.username,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: testData.subject.name,
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Create multiple courses and associate with subject
            const expectedCourses: Array<{
              id: string;
              name: string;
              grade: string;
              section: string;
            }> = [];

            for (const courseData of testData.courses) {
              // Check if course already exists with this grade-section combination
              let existingCourse = await courseRepo.findOne({
                where: {
                  grade: courseData.grade,
                  section: courseData.section
                }
              });

              let courseId: string;
              if (existingCourse) {
                // Use existing course
                courseId = existingCourse.id;
              } else {
                // Create new course
                courseId = randomUUID();
                const course = courseRepo.create({
                  id: courseId,
                  name: courseData.name,
                  grade: courseData.grade,
                  section: courseData.section
                });
                await courseRepo.save(course);
              }
              
              courseIds.push(courseId);

              // Associate subject with course
              await subjectCourseRepo.insert({
                subjectId: subjectId,
                courseId: courseId
              });

              // Store expected course data
              expectedCourses.push({
                id: courseId,
                name: courseData.name,
                grade: courseData.grade,
                section: courseData.section
              });
            }

            // Query the subject
            const retrievedSubject = await academicService.getSubject(subjectId);

            // Verify subject was retrieved
            expect(retrievedSubject).not.toBeNull();
            expect(retrievedSubject!.id).toBe(subjectId);
            expect(retrievedSubject!.name).toBe(testData.subject.name);
            expect(retrievedSubject!.teacherId).toBe(teacherId);
            expect(retrievedSubject!.teacherName).toBe(testData.subject.teacher.fullName);

            // Verify all courses are present
            expect(retrievedSubject!.courses).toHaveLength(expectedCourses.length);

            // Verify each course with correct data
            for (const expectedCourse of expectedCourses) {
              const foundCourse = retrievedSubject!.courses.find((c: any) => c.id === expectedCourse.id);
              
              expect(foundCourse).toBeDefined();
              // Verify grade and section match (name might differ if we reused an existing course)
              expect(foundCourse!.grade).toBe(expectedCourse.grade);
              expect(foundCourse!.section).toBe(expectedCourse.section);
            }

            // Verify no extra courses are returned
            const retrievedCourseIds = retrievedSubject!.courses.map((c: any) => c.id);
            expect(retrievedCourseIds.sort()).toEqual(courseIds.sort());

            // Verify that the subject has multiple courses (property requirement)
            expect(retrievedSubject!.courses.length).toBeGreaterThanOrEqual(2);

          } finally {
            // Clean up for next iteration
            try {
              if (subjectId) {
                await subjectCourseRepo.delete({ subjectId });
                await subjectRepo.delete(subjectId);
              }
              // Don't delete courses as they might be reused
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test

  /**
   * **Validates: Requirements 10.4**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 24: Filtrado de estudiantes por materia y curso
   * 
   * Property: For ANY query of students filtered by a specific subject and course, all returned students
   * must be enrolled in that subject and belong to that course, and no students from other subjects or
   * courses should appear.
   */
  test('Property 24: Filtrado de estudiantes por materia y curso', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Arbitrary generator for test scenario with:
    // - A teacher with a subject
    // - Multiple courses (some associated with the subject, some not)
    // - Students in different courses
    const arbitraryFilteringScenario = () => fc.record({
      teacher: fc.record({
        fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
        email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`),
        username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `teacher_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`)
      }),
      subject: fc.record({
        name: fc.string({ minLength: 5, maxLength: 50 }).map(s => `Subject ${s.replace(/[^a-zA-Z0-9\s]/g, 'A')}`)
      }),
      // Number of other courses to create
      numOtherCourses: fc.integer({ min: 1, max: 3 }),
      // Students in target course (should be returned)
      studentsInTargetCourse: fc.array(
        fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
        { minLength: 1, maxLength: 4 }
      ),
      // Students in other courses (should NOT be returned)
      studentsInOtherCourses: fc.array(
        fc.record({
          name: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
          courseIndex: fc.integer({ min: 0, max: 2 }) // Index into otherCourses array
        }),
        { minLength: 1, maxLength: 3 }
      )
    }).map(data => {
      // Generate unique courses with different grade/section combinations
      const grades = ['1', '2', '3', '4', '5', '6'];
      const sections = ['A', 'B', 'C', 'D'];
      
      // Target course uses first combination
      const targetCourse = {
        name: `Course 1A`,
        grade: '1',
        section: 'A'
      };
      
      // Other courses use different combinations
      const otherCourses = [];
      for (let i = 0; i < data.numOtherCourses; i++) {
        const gradeIndex = (i + 1) % grades.length;
        const sectionIndex = Math.floor((i + 1) / grades.length) % sections.length;
        otherCourses.push({
          name: `Course ${grades[gradeIndex]}${sections[sectionIndex]}`,
          grade: grades[gradeIndex],
          section: sections[sectionIndex]
        });
      }
      
      return {
        teacher: data.teacher,
        subject: data.subject,
        targetCourse,
        otherCourses,
        studentsInTargetCourse: data.studentsInTargetCourse,
        studentsInOtherCourses: data.studentsInOtherCourses
      };
    });

    await fc.assert(
      fc.asyncProperty(
        arbitraryFilteringScenario(),
        async (testData) => {
          const teacherRepo = AppDataSource.getRepository(Teacher);
          const subjectRepo = AppDataSource.getRepository(Subject);
          const courseRepo = AppDataSource.getRepository(Course);
          const studentRepo = AppDataSource.getRepository(Student);
          const subjectCourseRepo = AppDataSource.getRepository('SubjectCourse');

          let teacherId: string | null = null;
          let subjectId: string | null = null;
          let targetCourseId: string | null = null;
          const otherCourseIds: string[] = [];
          const allStudentIds: string[] = [];

          try {
            // Create teacher
            teacherId = randomUUID();
            const passwordHash = await bcrypt.hash('password123', 10);
            const teacher = teacherRepo.create({
              id: teacherId,
              fullName: testData.teacher.fullName,
              email: testData.teacher.email,
              username: testData.teacher.username,
              passwordHash: passwordHash
            });
            await teacherRepo.save(teacher);

            // Create subject
            subjectId = randomUUID();
            const subject = subjectRepo.create({
              id: subjectId,
              name: testData.subject.name,
              teacherId: teacherId
            });
            await subjectRepo.save(subject);

            // Create target course
            targetCourseId = randomUUID();
            const targetCourse = courseRepo.create({
              id: targetCourseId,
              name: testData.targetCourse.name,
              grade: testData.targetCourse.grade,
              section: testData.targetCourse.section
            });
            await courseRepo.save(targetCourse);

            // Associate subject with target course
            await subjectCourseRepo.insert({
              subjectId: subjectId,
              courseId: targetCourseId
            });

            // Create other courses (not all associated with the subject)
            for (let i = 0; i < testData.otherCourses.length; i++) {
              const courseData = testData.otherCourses[i];
              const courseId = randomUUID();
              otherCourseIds.push(courseId);

              const course = courseRepo.create({
                id: courseId,
                name: courseData.name,
                grade: courseData.grade,
                section: courseData.section
              });
              await courseRepo.save(course);

              // Associate only the first other course with the subject (if any)
              // This creates a scenario where some courses are associated and some are not
              if (i === 0 && testData.otherCourses.length > 0) {
                await subjectCourseRepo.insert({
                  subjectId: subjectId,
                  courseId: courseId
                });
              }
            }

            // Create students in target course (these SHOULD be returned)
            const expectedStudentIds: string[] = [];
            for (const studentName of testData.studentsInTargetCourse) {
              const studentId = randomUUID();
              allStudentIds.push(studentId);
              expectedStudentIds.push(studentId);

              const student = studentRepo.create({
                id: studentId,
                fullName: studentName,
                courseId: targetCourseId
              });
              await studentRepo.save(student);
            }

            // Create students in other courses (these should NOT be returned)
            for (const studentData of testData.studentsInOtherCourses) {
              const courseIndex = studentData.courseIndex % testData.otherCourses.length;
              const courseId = otherCourseIds[courseIndex];

              if (courseId) {
                const studentId = randomUUID();
                allStudentIds.push(studentId);

                const student = studentRepo.create({
                  id: studentId,
                  fullName: studentData.name,
                  courseId: courseId
                });
                await studentRepo.save(student);
              }
            }

            // Query students filtered by subject and course
            const filteredStudents = await academicService.getStudentsByTeacher(
              teacherId,
              subjectId,
              targetCourseId
            );

            // PROPERTY VERIFICATION:
            // 1. All returned students must be in the target course
            for (const student of filteredStudents) {
              expect(student.courseId).toBe(targetCourseId);
            }

            // 2. All returned students must be enrolled in the subject (through the course)
            // This is implicitly verified by the courseId check since we only associated
            // the target course with the subject

            // 3. The number of returned students should match expected students in target course
            expect(filteredStudents.length).toBe(expectedStudentIds.length);

            // 4. All expected students should be present
            const returnedStudentIds = filteredStudents.map(s => s.id);
            expect(returnedStudentIds.sort()).toEqual(expectedStudentIds.sort());

            // 5. No students from other courses should appear
            for (const student of filteredStudents) {
              expect(otherCourseIds).not.toContain(student.courseId);
            }

            // 6. Verify that each returned student has the correct course name
            for (const student of filteredStudents) {
              expect(student.courseName).toBe(testData.targetCourse.name);
            }

          } finally {
            // Clean up for next iteration
            try {
              for (const studentId of allStudentIds) {
                await studentRepo.delete(studentId);
              }
              if (subjectId) {
                await subjectCourseRepo.delete({ subjectId });
                await subjectRepo.delete(subjectId);
              }
              if (targetCourseId) {
                await courseRepo.delete(targetCourseId);
              }
              for (const courseId of otherCourseIds) {
                await courseRepo.delete(courseId);
              }
              if (teacherId) {
                await teacherRepo.delete(teacherId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 120000); // 120 second timeout for this test
});

