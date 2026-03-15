import { AppDataSource } from '../src/config/database';

/**
 * Test environment setup for property-based testing
 * 
 * This file configures:
 * - Database connection (PostgreSQL for integration tests)
 * - Database cleanup between tests
 * - Minimum 100 iterations per property test (configured in jest.config.js)
 */

// Global test database setup
beforeAll(async () => {
  // Initialize database connection for tests
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
}, 30000); // 30 second timeout for database initialization

afterAll(async () => {
  // Close database connections after all tests
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
}, 30000);

beforeEach(async () => {
  // Clean database before each test to ensure test isolation
  // This ensures each test starts with a clean slate
  const queryRunner = AppDataSource.createQueryRunner();
  
  try {
    // Disable foreign key checks temporarily for cleanup
    await queryRunner.query('SET session_replication_role = replica;');
    
    // Truncate all tables in the correct order to handle foreign keys
    // Order matters: child tables first, then parent tables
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
  } catch (error) {
    // If tables don't exist yet, log warning but don't fail
    console.warn('Warning: Could not clean database tables:', error);
  } finally {
    await queryRunner.release();
  }
}, 10000); // 10 second timeout for cleanup
