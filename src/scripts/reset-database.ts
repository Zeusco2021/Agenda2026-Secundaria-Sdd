import 'reflect-metadata';
import { AppDataSource } from '../config/database';

async function resetDatabase() {
  try {
    console.log('Connecting to database...');
    await AppDataSource.initialize();
    console.log('✓ Connected');

    console.log('Dropping all tables...');
    await AppDataSource.dropDatabase();
    console.log('✓ Tables dropped');

    console.log('Running migrations...');
    await AppDataSource.runMigrations();
    console.log('✓ Migrations completed');

    console.log('\n✓ Database reset successfully!');

    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('Error resetting database:', error);
    process.exit(1);
  }
}

resetDatabase();
