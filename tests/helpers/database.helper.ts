import { AppDataSource } from '../../src/config/database';
import { Teacher } from '../../src/models/Teacher';
import { Parent } from '../../src/models/Parent';
import { Student } from '../../src/models/Student';
import { Course } from '../../src/models/Course';
import { Subject } from '../../src/models/Subject';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';

/**
 * Database helper functions for property-based testing
 * 
 * These helpers provide common database operations needed across tests:
 * - Creating test entities with proper relationships
 * - Cleaning up test data
 * - Seeding fixtures
 */

/**
 * Creates a teacher in the database with hashed password
 */
export async function createTeacher(data: {
  username: string;
  password: string;
  fullName: string;
  email: string;
}): Promise<Teacher> {
  const teacherRepo = AppDataSource.getRepository(Teacher);
  const passwordHash = await bcrypt.hash(data.password, 10);
  
  const teacher = teacherRepo.create({
    id: randomUUID(),
    username: data.username,
    fullName: data.fullName,
    email: data.email,
    passwordHash
  });
  
  return await teacherRepo.save(teacher);
}

/**
 * Creates a parent in the database with hashed password
 */
export async function createParent(data: {
  username: string;
  password: string;
  fullName: string;
  email: string;
  phone?: string;
}): Promise<Parent> {
  const parentRepo = AppDataSource.getRepository(Parent);
  const passwordHash = await bcrypt.hash(data.password, 10);
  
  const parent = parentRepo.create({
    id: randomUUID(),
    username: data.username,
    fullName: data.fullName,
    email: data.email,
    passwordHash,
    phone: data.phone || null
  });
  
  return await parentRepo.save(parent);
}

/**
 * Creates a course in the database
 */
export async function createCourse(data: {
  name: string;
  grade: string;
  section: string;
}): Promise<Course> {
  const courseRepo = AppDataSource.getRepository(Course);
  
  const course = courseRepo.create({
    id: randomUUID(),
    name: data.name,
    grade: data.grade,
    section: data.section
  });
  
  return await courseRepo.save(course);
}

/**
 * Creates a student in the database
 */
export async function createStudent(data: {
  fullName: string;
  courseId: string;
}): Promise<Student> {
  const studentRepo = AppDataSource.getRepository(Student);
  
  const student = studentRepo.create({
    id: randomUUID(),
    fullName: data.fullName,
    courseId: data.courseId
  });
  
  return await studentRepo.save(student);
}

/**
 * Creates a subject in the database
 */
export async function createSubject(data: {
  name: string;
  teacherId: string;
}): Promise<Subject> {
  const subjectRepo = AppDataSource.getRepository(Subject);
  
  const subject = subjectRepo.create({
    id: randomUUID(),
    name: data.name,
    teacherId: data.teacherId
  });
  
  return await subjectRepo.save(subject);
}

/**
 * Cleans all data from the database
 * Useful for ensuring test isolation
 */
export async function cleanDatabase(): Promise<void> {
  const queryRunner = AppDataSource.createQueryRunner();
  
  try {
    // Disable foreign key checks temporarily
    await queryRunner.query('SET session_replication_role = replica;');
    
    // Truncate all tables
    await queryRunner.query('TRUNCATE TABLE read_confirmations RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE notifications RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE school_day_events RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE school_days RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE subject_courses RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE student_parents RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE students RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE subjects RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE courses RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE teachers RESTART IDENTITY CASCADE;');
    await queryRunner.query('TRUNCATE TABLE parents RESTART IDENTITY CASCADE;');
    
    // Re-enable foreign key checks
    await queryRunner.query('SET session_replication_role = DEFAULT;');
  } finally {
    await queryRunner.release();
  }
}

/**
 * Seeds the database with basic test fixtures
 * Useful for tests that need pre-existing data
 */
export async function seedBasicFixtures() {
  // Create a test course
  const course = await createCourse({
    name: '7th Grade A',
    grade: '7',
    section: 'A'
  });
  
  // Create a test teacher
  const teacher = await createTeacher({
    username: 'test_teacher',
    password: 'password123',
    fullName: 'Test Teacher',
    email: 'teacher@test.com'
  });
  
  // Create a test parent
  const parent = await createParent({
    username: 'test_parent',
    password: 'password123',
    fullName: 'Test Parent',
    email: 'parent@test.com'
  });
  
  // Create a test student
  const student = await createStudent({
    fullName: 'Test Student',
    courseId: course.id
  });
  
  // Create a test subject
  const subject = await createSubject({
    name: 'Mathematics',
    teacherId: teacher.id
  });
  
  return {
    course,
    teacher,
    parent,
    student,
    subject
  };
}
