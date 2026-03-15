# Database Setup Guide

This guide explains how to set up and initialize the database for the School Agenda application.

## Prerequisites

- PostgreSQL 12 or higher installed and running
- Node.js 16 or higher
- npm or yarn package manager

## Environment Configuration

1. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Configure your database connection in `.env`:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=your_password
   DB_DATABASE=agenda_escolar
   NODE_ENV=development
   PORT=3000
   JWT_SECRET=your_jwt_secret_key
   ```

## Database Setup Process

### Option 1: Quick Setup (Recommended for Development)

Run the complete setup with a single command:

```bash
npm run db:setup
```

This command will:
1. Initialize the database connection
2. Run all migrations to create tables
3. Populate the database with seed data

### Option 2: Step-by-Step Setup

#### Step 1: Initialize Database

Create the database schema and run migrations:

```bash
npm run db:init
```

This will:
- Connect to PostgreSQL
- Create all required tables
- Set up foreign key relationships
- Create indexes for performance

**Tables Created:**
- `teachers` - Teacher accounts and information
- `parents` - Parent accounts and information
- `students` - Student records
- `courses` - Course/grade information
- `subjects` - Subject/class information
- `student_parents` - Student-parent relationships
- `subject_courses` - Subject-course associations
- `notifications` - Notification messages
- `read_confirmations` - Reading confirmations
- `school_days` - School calendar days
- `school_day_events` - Events for school days

#### Step 2: Seed Initial Data

Populate the database with test data:

```bash
npm run db:seed
```

This will create:
- **3 Teachers:**
  - Prof. María González (Mathematics) - username: `mgonzalez`
  - Prof. Carlos Ramírez (Natural Sciences) - username: `cramirez`
  - Prof. Ana Martínez (History) - username: `amartinez`

- **9 Parents:**
  - Various parent accounts with different relationship types
  - Usernames: `jperez`, `lperez`, `rgarcia`, `clopez`, `mtorres`, `storres`, `dfernandez`, `eruiz`, `pmorales`

- **6 Students:**
  - Distributed across 3 courses (7th Grade A, 7th Grade B, 8th Grade A)
  - Each student associated with 1-2 parents

- **3 Courses:**
  - 7th Grade Section A
  - 7th Grade Section B
  - 8th Grade Section A

- **3 Subjects:**
  - Matemáticas (Mathematics)
  - Ciencias Naturales (Natural Sciences)
  - Historia (History)

- **School Days:**
  - All weekdays (Monday-Friday) for the current month
  - 3 sample events distributed throughout the month

**Test Credentials:**
- All users have the same password: `password123`
- Use the usernames listed above to log in

## Database Management Commands

### Reset Database

To drop all tables and recreate them (WARNING: This deletes all data):

```bash
npm run db:reset
```

### Run Migrations

To run pending migrations:

```bash
npm run migration:run
```

### Revert Last Migration

To revert the most recent migration:

```bash
npm run migration:revert
```

## Database Schema Overview

### Entity Relationships

```
Teacher (1) ──< (N) Subject (N) >── (N) Course
                      │
                      │
                      ▼
                Notification
                      │
                      ├──> Student (N) ──< (N) Parent
                      │         │
                      │         └──> Course
                      │
                      └──> ReadConfirmation (N) ──< (1) Parent

SchoolDay (1) ──< (N) SchoolDayEvent
```

### Key Features

1. **Multi-parent Support:** Each student can have multiple parents/guardians
2. **Multi-subject Teachers:** Teachers can teach multiple subjects
3. **Multi-course Subjects:** Subjects can be taught to multiple courses
4. **Notification Tracking:** Full tracking of who received and confirmed notifications
5. **Calendar Management:** School days with associated events

## Verification

After setup, verify the database is working:

1. Start the server:
   ```bash
   npm run dev
   ```

2. Check the health endpoint:
   ```bash
   curl http://localhost:3000/health
   ```

3. Test authentication with a teacher account:
   ```bash
   curl -X POST http://localhost:3000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"mgonzalez","password":"password123"}'
   ```

## Troubleshooting

### Connection Refused

If you get a connection refused error:
- Verify PostgreSQL is running: `pg_isready`
- Check your `.env` configuration
- Ensure the database exists: `createdb agenda_escolar`

### Permission Denied

If you get permission errors:
- Verify your PostgreSQL user has CREATE DATABASE privileges
- Check the username and password in `.env`

### Tables Already Exist

If migrations fail because tables exist:
- Run `npm run db:reset` to start fresh
- Or manually drop the database and recreate it

### Seed Data Already Exists

If seeding fails due to duplicate data:
- Run `npm run db:reset` to clear all data
- Then run `npm run db:setup` to reinitialize

## Production Considerations

For production deployment:

1. **Never use seed data in production** - Create real data through the application
2. **Use strong passwords** - Change the JWT_SECRET to a secure random value
3. **Enable SSL** - Configure PostgreSQL to use SSL connections
4. **Backup regularly** - Set up automated database backups
5. **Use migrations** - Always use migrations for schema changes, never synchronize

## Next Steps

After setting up the database:

1. Review the [API Documentation](../README.md) for available endpoints
2. Check the [Testing Guide](../tests/README.md) for running tests
3. See [Error Handling Guide](./error-handling-guide.md) for error codes
4. Review [Validation Guide](./validation-quick-reference.md) for input validation rules
