import 'reflect-metadata';
import { AppDataSource } from '../config/database';

async function initializeDatabase() {
  try {
    console.log('Initializing database connection...');
    await AppDataSource.initialize();
    console.log('✓ Database connection established');

    console.log('Running migrations...');
    await AppDataSource.runMigrations();
    console.log('✓ Migrations completed successfully');

    console.log('\nDatabase schema is ready!');
    console.log('\nTables created:');
    console.log('  - teachers');
    console.log('  - parents');
    console.log('  - courses');
    console.log('  - students');
    console.log('  - student_parents');
    console.log('  - subjects');
    console.log('  - subject_courses');
    console.log('  - notifications');
    console.log('  - read_confirmations');
    console.log('  - school_days');
    console.log('  - school_day_events');

    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

initializeDatabase();
