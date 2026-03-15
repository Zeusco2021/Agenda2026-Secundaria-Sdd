# Database Setup Guide

## Overview

This document describes the database schema for the Agenda Escolar application. The system uses PostgreSQL with TypeORM as the ORM.

## Database Schema

The application uses 11 tables to manage the school agenda system:

### Core User Tables
- **teachers**: Teacher accounts with authentication credentials
- **parents**: Parent/guardian accounts with authentication credentials

### Academic Structure Tables
- **courses**: School courses/classes (e.g., "7th Grade Section A")
- **students**: Student records linked to courses
- **subjects**: Academic subjects taught by teachers
- **student_parents**: Many-to-many relationship between students and parents
- **subject_courses**: Many-to-many relationship between subjects and courses

### Communication Tables
- **notifications**: Messages sent from teachers to parents
- **read_confirmations**: Tracking which parents have read notifications

### Calendar Tables
- **school_days**: Days marked as school days
- **school_day_events**: Events scheduled on specific school days

## Key Relationships

1. **Teacher → Subjects**: One teacher can teach multiple subjects (1:N)
2. **Subject → Courses**: One subject can be taught to multiple courses (N:M)
3. **Course → Students**: One course has multiple students (1:N)
4. **Student → Parents**: One student can have multiple parents/guardians (N:M)
5. **Notification → ReadConfirmations**: One notification can have multiple read confirmations (1:N)

## Important Indexes

The following indexes are created for query performance:

- `notifications(teacher_id, sent_at)` - For teacher notification history
- `notifications(student_id, sent_at)` - For filtering by student
- `read_confirmations(parent_id, confirmed_at)` - For parent notification history
- `read_confirmations(notification_id, parent_id)` - For unique confirmation constraint
- `school_days(date)` - For calendar queries

## Setup Instructions

### 1. Install PostgreSQL

Make sure PostgreSQL is installed and running on your system.

### 2. Create Database

```bash
createdb agenda_escolar
```

Or using psql:
```sql
CREATE DATABASE agenda_escolar;
```

### 3. Configure Environment

Copy `.env.example` to `.env` and update the database credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=agenda_escolar
```

### 4. Run Migrations

The application uses TypeORM migrations. To run migrations:

```bash
npm run build
node -e "require('./dist/config/database').AppDataSource.initialize().then(ds => ds.runMigrations()).then(() => process.exit(0))"
```

Or if synchronize is enabled in development mode, the schema will be created automatically when the application starts.

### 5. Verify Setup

Start the application:

```bash
npm run dev
```

Check the health endpoint:
```bash
curl http://localhost:3000/health
```

## Entity Models

All entity models are located in `src/models/` and use TypeORM decorators:

- `Teacher.ts` - Teacher entity
- `Parent.ts` - Parent entity
- `Student.ts` - Student entity
- `Course.ts` - Course entity
- `Subject.ts` - Subject entity
- `StudentParent.ts` - Student-Parent relationship
- `SubjectCourse.ts` - Subject-Course relationship
- `Notification.ts` - Notification entity
- `ReadConfirmation.ts` - Read confirmation entity
- `SchoolDay.ts` - School day entity
- `SchoolDayEvent.ts` - School day event entity

## Foreign Key Constraints

The schema enforces referential integrity with the following constraints:

- **ON DELETE RESTRICT**: Used for core relationships (teacher-subject, course-student) to prevent accidental deletion
- **ON DELETE CASCADE**: Used for dependent relationships (student-parents, read confirmations) to clean up related data

## Unique Constraints

- `courses(grade, section)` - Prevents duplicate course definitions
- `read_confirmations(notification_id, parent_id)` - Prevents duplicate confirmations
- `school_days(date)` - Ensures each date appears only once

## Data Types

- **IDs**: VARCHAR(36) - Supports UUIDs
- **Names/Titles**: VARCHAR(255)
- **Content**: TEXT - For notification content and descriptions
- **Dates**: DATE - For calendar dates
- **Timestamps**: TIMESTAMP - For created_at, updated_at, sent_at, confirmed_at
- **Enums**: VARCHAR with CHECK constraint - For relationship_type

## Testing

For testing, you can use a separate test database:

```env
# In .env.test
DB_DATABASE=agenda_escolar_test
```

The test setup will automatically create and clean the database between tests.
