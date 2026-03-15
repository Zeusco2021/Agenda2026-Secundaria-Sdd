import { AcademicService } from '../../src/modules/academic/academic.service';
import { AppDataSource } from '../../src/config/database';
import { Teacher } from '../../src/models/Teacher';
import { Parent } from '../../src/models/Parent';
import { Student } from '../../src/models/Student';
import { Course } from '../../src/models/Course';
import { Subject } from '../../src/models/Subject';
import { StudentParent, RelationshipType } from '../../src/models/StudentParent';
import { SubjectCourse } from '../../src/models/SubjectCourse';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';

describe('AcademicService', () => {
  let academicService: AcademicService;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    academicService = new AcademicService();
  });

  afterAll(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  beforeEach(async () => {
    // Clean up database before each test
    const studentParentRepo = AppDataSource.getRepository(StudentParent);
    const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
    const studentRepo = AppDataSource.getRepository(Student);
    const parentRepo = AppDataSource.getRepository(Parent);
    const subjectRepo = AppDataSource.getRepository(Subject);
    const teacherRepo = AppDataSource.getRepository(Teacher);
    const courseRepo = AppDataSource.getRepository(Course);

    await studentParentRepo.clear();
    await subjectCourseRepo.clear();
    await studentRepo.clear();
    await parentRepo.clear();
    await subjectRepo.clear();
    await teacherRepo.clear();
    await courseRepo.clear();
  });

  describe('getStudent', () => {
    it('should return student with course and parents', async () => {
      // Create test data
      const courseRepo = AppDataSource.getRepository(Course);
      const course = courseRepo.create({
        id: randomUUID(),
        name: '7th Grade A',
        grade: '7',
        section: 'A'
      });
      await courseRepo.save(course);

      const studentRepo = AppDataSource.getRepository(Student);
      const student = studentRepo.create({
        id: randomUUID(),
        fullName: 'John Student',
        courseId: course.id
      });
      await studentRepo.save(student);

      const parentRepo = AppDataSource.getRepository(Parent);
      const passwordHash = await bcrypt.hash('password', 10);
      const parent = parentRepo.create({
        id: randomUUID(),
        fullName: 'Jane Parent',
        email: 'parent@test.com',
        username: 'parent1',
        passwordHash,
        phone: '1234567890'
      });
      await parentRepo.save(parent);

      const studentParentRepo = AppDataSource.getRepository(StudentParent);
      const studentParent = studentParentRepo.create({
        studentId: student.id,
        parentId: parent.id,
        relationshipType: RelationshipType.MOTHER
      });
      await studentParentRepo.save(studentParent);

      // Test
      const result = await academicService.getStudent(student.id);

      expect(result).toBeDefined();
      expect(result?.id).toBe(student.id);
      expect(result?.fullName).toBe('John Student');
      expect(result?.courseId).toBe(course.id);
      expect(result?.courseName).toBe('7th Grade A');
      expect(result?.parents).toHaveLength(1);
      expect(result?.parents[0].id).toBe(parent.id);
      expect(result?.parents[0].fullName).toBe('Jane Parent');
      expect(result?.parents[0].relationshipType).toBe(RelationshipType.MOTHER);
      expect(result?.parents[0].email).toBe('parent@test.com');
      expect(result?.parents[0].phone).toBe('1234567890');
    });

    it('should return null for non-existent student', async () => {
      const result = await academicService.getStudent(randomUUID());
      expect(result).toBeNull();
    });
  });

  describe('getParent', () => {
    it('should return parent information', async () => {
      const parentRepo = AppDataSource.getRepository(Parent);
      const passwordHash = await bcrypt.hash('password', 10);
      const parent = parentRepo.create({
        id: randomUUID(),
        fullName: 'Jane Parent',
        email: 'parent@test.com',
        username: 'parent1',
        passwordHash,
        phone: '1234567890'
      });
      await parentRepo.save(parent);

      const result = await academicService.getParent(parent.id);

      expect(result).toBeDefined();
      expect(result?.id).toBe(parent.id);
      expect(result?.fullName).toBe('Jane Parent');
      expect(result?.email).toBe('parent@test.com');
      expect(result?.phone).toBe('1234567890');
    });

    it('should return null for non-existent parent', async () => {
      const result = await academicService.getParent(randomUUID());
      expect(result).toBeNull();
    });
  });

  describe('getTeacher', () => {
    it('should return teacher with subjects and courses', async () => {
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await bcrypt.hash('password', 10);
      const teacher = teacherRepo.create({
        id: randomUUID(),
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        username: 'teacher1',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const subjectRepo = AppDataSource.getRepository(Subject);
      const subject = subjectRepo.create({
        id: randomUUID(),
        name: 'Mathematics',
        teacherId: teacher.id
      });
      await subjectRepo.save(subject);

      const courseRepo = AppDataSource.getRepository(Course);
      const course = courseRepo.create({
        id: randomUUID(),
        name: '7th Grade A',
        grade: '7',
        section: 'A'
      });
      await courseRepo.save(course);

      const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
      const subjectCourse = subjectCourseRepo.create({
        subjectId: subject.id,
        courseId: course.id
      });
      await subjectCourseRepo.save(subjectCourse);

      const result = await academicService.getTeacher(teacher.id);

      expect(result).toBeDefined();
      expect(result?.id).toBe(teacher.id);
      expect(result?.fullName).toBe('John Teacher');
      expect(result?.email).toBe('teacher@test.com');
      expect(result?.subjects).toHaveLength(1);
      expect(result?.subjects[0].id).toBe(subject.id);
      expect(result?.subjects[0].name).toBe('Mathematics');
      expect(result?.subjects[0].courses).toHaveLength(1);
      expect(result?.subjects[0].courses[0].id).toBe(course.id);
    });

    it('should return null for non-existent teacher', async () => {
      const result = await academicService.getTeacher(randomUUID());
      expect(result).toBeNull();
    });
  });

  describe('getSubject', () => {
    it('should return subject with teacher and courses', async () => {
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await bcrypt.hash('password', 10);
      const teacher = teacherRepo.create({
        id: randomUUID(),
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        username: 'teacher1',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const subjectRepo = AppDataSource.getRepository(Subject);
      const subject = subjectRepo.create({
        id: randomUUID(),
        name: 'Mathematics',
        teacherId: teacher.id
      });
      await subjectRepo.save(subject);

      const courseRepo = AppDataSource.getRepository(Course);
      const course = courseRepo.create({
        id: randomUUID(),
        name: '7th Grade A',
        grade: '7',
        section: 'A'
      });
      await courseRepo.save(course);

      const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
      const subjectCourse = subjectCourseRepo.create({
        subjectId: subject.id,
        courseId: course.id
      });
      await subjectCourseRepo.save(subjectCourse);

      const result = await academicService.getSubject(subject.id);

      expect(result).toBeDefined();
      expect(result?.id).toBe(subject.id);
      expect(result?.name).toBe('Mathematics');
      expect(result?.teacherId).toBe(teacher.id);
      expect(result?.teacherName).toBe('John Teacher');
      expect(result?.courses).toHaveLength(1);
      expect(result?.courses[0].id).toBe(course.id);
    });

    it('should return null for non-existent subject', async () => {
      const result = await academicService.getSubject(randomUUID());
      expect(result).toBeNull();
    });
  });

  describe('getCourse', () => {
    it('should return course information', async () => {
      const courseRepo = AppDataSource.getRepository(Course);
      const course = courseRepo.create({
        id: randomUUID(),
        name: '7th Grade A',
        grade: '7',
        section: 'A'
      });
      await courseRepo.save(course);

      const result = await academicService.getCourse(course.id);

      expect(result).toBeDefined();
      expect(result?.id).toBe(course.id);
      expect(result?.name).toBe('7th Grade A');
      expect(result?.grade).toBe('7');
      expect(result?.section).toBe('A');
    });

    it('should return null for non-existent course', async () => {
      const result = await academicService.getCourse(randomUUID());
      expect(result).toBeNull();
    });
  });

  describe('getParentsByStudent', () => {
    it('should return all parents of a student', async () => {
      const courseRepo = AppDataSource.getRepository(Course);
      const course = courseRepo.create({
        id: randomUUID(),
        name: '7th Grade A',
        grade: '7',
        section: 'A'
      });
      await courseRepo.save(course);

      const studentRepo = AppDataSource.getRepository(Student);
      const student = studentRepo.create({
        id: randomUUID(),
        fullName: 'John Student',
        courseId: course.id
      });
      await studentRepo.save(student);

      const parentRepo = AppDataSource.getRepository(Parent);
      const passwordHash = await bcrypt.hash('password', 10);
      
      const mother = parentRepo.create({
        id: randomUUID(),
        fullName: 'Jane Mother',
        email: 'mother@test.com',
        username: 'mother1',
        passwordHash
      });
      await parentRepo.save(mother);

      const father = parentRepo.create({
        id: randomUUID(),
        fullName: 'John Father',
        email: 'father@test.com',
        username: 'father1',
        passwordHash
      });
      await parentRepo.save(father);

      const studentParentRepo = AppDataSource.getRepository(StudentParent);
      await studentParentRepo.save([
        {
          studentId: student.id,
          parentId: mother.id,
          relationshipType: RelationshipType.MOTHER
        },
        {
          studentId: student.id,
          parentId: father.id,
          relationshipType: RelationshipType.FATHER
        }
      ]);

      const result = await academicService.getParentsByStudent(student.id);

      expect(result).toHaveLength(2);
      expect(result.find(p => p.relationshipType === RelationshipType.MOTHER)).toBeDefined();
      expect(result.find(p => p.relationshipType === RelationshipType.FATHER)).toBeDefined();
    });

    it('should return empty array for student with no parents', async () => {
      const result = await academicService.getParentsByStudent(randomUUID());
      expect(result).toEqual([]);
    });
  });

  describe('getSubjectsByTeacher', () => {
    it('should return all subjects taught by a teacher', async () => {
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await bcrypt.hash('password', 10);
      const teacher = teacherRepo.create({
        id: randomUUID(),
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        username: 'teacher1',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const subjectRepo = AppDataSource.getRepository(Subject);
      const math = subjectRepo.create({
        id: randomUUID(),
        name: 'Mathematics',
        teacherId: teacher.id
      });
      const science = subjectRepo.create({
        id: randomUUID(),
        name: 'Science',
        teacherId: teacher.id
      });
      await subjectRepo.save([math, science]);

      const result = await academicService.getSubjectsByTeacher(teacher.id);

      expect(result).toHaveLength(2);
      expect(result.find(s => s.name === 'Mathematics')).toBeDefined();
      expect(result.find(s => s.name === 'Science')).toBeDefined();
    });

    it('should return empty array for teacher with no subjects', async () => {
      const result = await academicService.getSubjectsByTeacher(randomUUID());
      expect(result).toEqual([]);
    });
  });

  describe('getCoursesByTeacher', () => {
    it('should return unique courses from all teacher subjects', async () => {
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await bcrypt.hash('password', 10);
      const teacher = teacherRepo.create({
        id: randomUUID(),
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        username: 'teacher1',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const subjectRepo = AppDataSource.getRepository(Subject);
      const math = subjectRepo.create({
        id: randomUUID(),
        name: 'Mathematics',
        teacherId: teacher.id
      });
      const science = subjectRepo.create({
        id: randomUUID(),
        name: 'Science',
        teacherId: teacher.id
      });
      await subjectRepo.save([math, science]);

      const courseRepo = AppDataSource.getRepository(Course);
      const course7A = courseRepo.create({
        id: randomUUID(),
        name: '7th Grade A',
        grade: '7',
        section: 'A'
      });
      const course7B = courseRepo.create({
        id: randomUUID(),
        name: '7th Grade B',
        grade: '7',
        section: 'B'
      });
      await courseRepo.save([course7A, course7B]);

      const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
      await subjectCourseRepo.save([
        { subjectId: math.id, courseId: course7A.id },
        { subjectId: math.id, courseId: course7B.id },
        { subjectId: science.id, courseId: course7A.id } // Same course, should be unique
      ]);

      const result = await academicService.getCoursesByTeacher(teacher.id);

      expect(result).toHaveLength(2);
      expect(result.find(c => c.section === 'A')).toBeDefined();
      expect(result.find(c => c.section === 'B')).toBeDefined();
    });
  });

  describe('getStudentsByTeacher', () => {
    it('should return all students when no filters applied', async () => {
      const { teacher, student } = await createTestData();

      const result = await academicService.getStudentsByTeacher(teacher.id);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(student.id);
      expect(result[0].fullName).toBe('John Student');
    });

    it('should filter students by subject', async () => {
      const { teacher, subject, student } = await createTestData();

      const result = await academicService.getStudentsByTeacher(teacher.id, subject.id);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(student.id);
    });

    it('should filter students by course', async () => {
      const { teacher, course, student } = await createTestData();

      const result = await academicService.getStudentsByTeacher(teacher.id, undefined, course.id);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(student.id);
    });

    it('should filter students by both subject and course', async () => {
      const { teacher, subject, course, student } = await createTestData();

      const result = await academicService.getStudentsByTeacher(teacher.id, subject.id, course.id);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(student.id);
    });

    it('should return empty array for non-matching filters', async () => {
      const { teacher } = await createTestData();

      const result = await academicService.getStudentsByTeacher(teacher.id, randomUUID());

      expect(result).toEqual([]);
    });

    it('should return empty array when teacher does not teach the course', async () => {
      const { teacher } = await createTestData();
      
      // Create another course not taught by this teacher
      const courseRepo = AppDataSource.getRepository(Course);
      const otherCourse = courseRepo.create({
        id: randomUUID(),
        name: '8th Grade A',
        grade: '8',
        section: 'A'
      });
      await courseRepo.save(otherCourse);

      const result = await academicService.getStudentsByTeacher(teacher.id, undefined, otherCourse.id);

      expect(result).toEqual([]);
    });
  });
});

// Helper function to create test data
async function createTestData() {
  const teacherRepo = AppDataSource.getRepository(Teacher);
  const passwordHash = await bcrypt.hash('password', 10);
  const teacher = teacherRepo.create({
    id: randomUUID(),
    fullName: 'John Teacher',
    email: 'teacher@test.com',
    username: 'teacher1',
    passwordHash
  });
  await teacherRepo.save(teacher);

  const subjectRepo = AppDataSource.getRepository(Subject);
  const subject = subjectRepo.create({
    id: randomUUID(),
    name: 'Mathematics',
    teacherId: teacher.id
  });
  await subjectRepo.save(subject);

  const courseRepo = AppDataSource.getRepository(Course);
  const course = courseRepo.create({
    id: randomUUID(),
    name: '7th Grade A',
    grade: '7',
    section: 'A'
  });
  await courseRepo.save(course);

  const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
  const subjectCourse = subjectCourseRepo.create({
    subjectId: subject.id,
    courseId: course.id
  });
  await subjectCourseRepo.save(subjectCourse);

  const studentRepo = AppDataSource.getRepository(Student);
  const student = studentRepo.create({
    id: randomUUID(),
    fullName: 'John Student',
    courseId: course.id
  });
  await studentRepo.save(student);

  const parentRepo = AppDataSource.getRepository(Parent);
  const parent = parentRepo.create({
    id: randomUUID(),
    fullName: 'Jane Parent',
    email: 'parent@test.com',
    username: 'parent1',
    passwordHash,
    phone: '1234567890'
  });
  await parentRepo.save(parent);

  const studentParentRepo = AppDataSource.getRepository(StudentParent);
  const studentParent = studentParentRepo.create({
    studentId: student.id,
    parentId: parent.id,
    relationshipType: RelationshipType.MOTHER
  });
  await studentParentRepo.save(studentParent);

  return { teacher, subject, course, student, parent };
}
