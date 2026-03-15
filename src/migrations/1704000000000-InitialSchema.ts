import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1704000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create teachers table
    await queryRunner.query(`
      CREATE TABLE teachers (
        id VARCHAR(36) PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create parents table
    await queryRunner.query(`
      CREATE TABLE parents (
        id VARCHAR(36) PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create courses table
    await queryRunner.query(`
      CREATE TABLE courses (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        grade VARCHAR(50) NOT NULL,
        section VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_course UNIQUE (grade, section)
      )
    `);

    // Create students table
    await queryRunner.query(`
      CREATE TABLE students (
        id VARCHAR(36) PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        course_id VARCHAR(36) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_student_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT
      )
    `);

    // Create student_parents table (many-to-many)
    await queryRunner.query(`
      CREATE TABLE student_parents (
        student_id VARCHAR(36) NOT NULL,
        parent_id VARCHAR(36) NOT NULL,
        relationship_type VARCHAR(20) NOT NULL CHECK (relationship_type IN ('FATHER', 'MOTHER', 'LEGAL_GUARDIAN', 'OTHER')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (student_id, parent_id),
        CONSTRAINT fk_student_parent_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        CONSTRAINT fk_student_parent_parent FOREIGN KEY (parent_id) REFERENCES parents(id) ON DELETE CASCADE
      )
    `);

    // Create subjects table
    await queryRunner.query(`
      CREATE TABLE subjects (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        teacher_id VARCHAR(36) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_subject_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT
      )
    `);

    // Create subject_courses table (many-to-many)
    await queryRunner.query(`
      CREATE TABLE subject_courses (
        subject_id VARCHAR(36) NOT NULL,
        course_id VARCHAR(36) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (subject_id, course_id),
        CONSTRAINT fk_subject_course_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
        CONSTRAINT fk_subject_course_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
      )
    `);

    // Create notifications table
    await queryRunner.query(`
      CREATE TABLE notifications (
        id VARCHAR(36) PRIMARY KEY,
        teacher_id VARCHAR(36) NOT NULL,
        subject_id VARCHAR(36) NOT NULL,
        student_id VARCHAR(36) NOT NULL,
        course_id VARCHAR(36) NOT NULL,
        content TEXT NOT NULL,
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_notification_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT,
        CONSTRAINT fk_notification_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE RESTRICT,
        CONSTRAINT fk_notification_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
        CONSTRAINT fk_notification_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT
      )
    `);

    // Create indexes for notifications
    await queryRunner.query(`
      CREATE INDEX idx_teacher ON notifications(teacher_id, sent_at)
    `);

    await queryRunner.query(`
      CREATE INDEX idx_student ON notifications(student_id, sent_at)
    `);

    // Create read_confirmations table
    await queryRunner.query(`
      CREATE TABLE read_confirmations (
        id VARCHAR(36) PRIMARY KEY,
        notification_id VARCHAR(36) NOT NULL,
        parent_id VARCHAR(36) NOT NULL,
        confirmed_at TIMESTAMP NULL DEFAULT NULL,
        CONSTRAINT fk_read_confirmation_notification FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE,
        CONSTRAINT fk_read_confirmation_parent FOREIGN KEY (parent_id) REFERENCES parents(id) ON DELETE CASCADE,
        CONSTRAINT unique_confirmation UNIQUE (notification_id, parent_id)
      )
    `);

    // Create indexes for read_confirmations
    await queryRunner.query(`
      CREATE INDEX idx_parent ON read_confirmations(parent_id, confirmed_at)
    `);

    // Create school_days table
    await queryRunner.query(`
      CREATE TABLE school_days (
        id VARCHAR(36) PRIMARY KEY,
        date DATE UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create index for school_days
    await queryRunner.query(`
      CREATE INDEX idx_date ON school_days(date)
    `);

    // Create school_day_events table
    await queryRunner.query(`
      CREATE TABLE school_day_events (
        id VARCHAR(36) PRIMARY KEY,
        school_day_id VARCHAR(36) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_school_day_event_school_day FOREIGN KEY (school_day_id) REFERENCES school_days(id) ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse order to respect foreign key constraints
    await queryRunner.query(`DROP TABLE IF EXISTS school_day_events`);
    await queryRunner.query(`DROP TABLE IF EXISTS school_days`);
    await queryRunner.query(`DROP TABLE IF EXISTS read_confirmations`);
    await queryRunner.query(`DROP TABLE IF EXISTS notifications`);
    await queryRunner.query(`DROP TABLE IF EXISTS subject_courses`);
    await queryRunner.query(`DROP TABLE IF EXISTS subjects`);
    await queryRunner.query(`DROP TABLE IF EXISTS student_parents`);
    await queryRunner.query(`DROP TABLE IF EXISTS students`);
    await queryRunner.query(`DROP TABLE IF EXISTS courses`);
    await queryRunner.query(`DROP TABLE IF EXISTS parents`);
    await queryRunner.query(`DROP TABLE IF EXISTS teachers`);
  }
}
