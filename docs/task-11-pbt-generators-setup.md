# Task 11: Property-Based Testing Generators and Environment Setup

## Overview

This document describes the implementation of Task 11, which configures data generators and test environment for property-based testing using fast-check.

## Implementation Summary

### Task 11.1: Data Generators (✓ Completed)

Created `tests/property/generators.ts` with the following generators:

#### Basic Generators

1. **arbitraryValidUser**
   - Generates: username, password, role, fullName, email
   - Username: 3-20 chars, alphanumeric with unique timestamp
   - Password: 8-30 chars
   - Role: TEACHER or PARENT
   - FullName: 5-50 chars, letters and spaces
   - Email: Valid email format with unique prefix

2. **arbitraryNotificationContent**
   - Generates: notification content strings
   - Length: 10-1000 characters
   - Returns readable text

3. **arbitraryDate**
   - Generates: valid dates
   - Range: 2020-01-01 to 2030-12-31
   - Useful for date-based operations

4. **arbitraryParentList**
   - Generates: array of 1-5 parent users
   - Each parent has PARENT role
   - Unique usernames and emails

5. **arbitraryMonthYear**
   - Generates: valid month and year combinations
   - Month: 1-12
   - Year: 2020-2030

#### Entity Generators

6. **arbitraryStudent**
   - Generates: student data with UUID id
   - FullName: 5-50 characters
   - CourseId: UUID format

7. **arbitraryTeacher**
   - Generates: teacher data with UUID id
   - Username: unique with 'teacher_' prefix
   - Password: 8-30 characters
   - FullName: 5-50 characters
   - Email: unique with 'teacher_' prefix

8. **arbitrarySubject**
   - Generates: subject data with UUID id
   - Name: 3-50 characters
   - TeacherId: UUID format

9. **arbitraryCourse**
   - Generates: course data with UUID id
   - Name: 3-50 characters
   - Grade: 1-12 or string representation
   - Section: A-Z or string representation

10. **arbitraryRelationshipType**
    - Generates: parent-student relationship types
    - Values: FATHER, MOTHER, LEGAL_GUARDIAN, OTHER

### Task 11.2: Test Environment Configuration (✓ Completed)

#### Database Configuration

**File: `tests/setup.ts`**

Configured global test setup with:
- Database initialization (30s timeout)
- Database cleanup between tests (10s timeout)
- Automatic table truncation with CASCADE
- Foreign key handling (session_replication_role)

**Cleanup Order:**
1. read_confirmations
2. notifications
3. school_day_events
4. school_days
5. subject_courses
6. student_parents
7. students
8. subjects
9. courses
10. teachers
11. parents

#### Jest Configuration

**File: `jest.config.js`**

Updated configuration:
- Test timeout: 60 seconds (for 100+ iterations)
- Setup file: `tests/setup.ts`
- Coverage thresholds maintained
- TypeScript configuration for ts-jest

#### Database Helpers

**File: `tests/helpers/database.helper.ts`**

Created helper functions:
- `createTeacher`: Creates teacher with hashed password
- `createParent`: Creates parent with hashed password
- `createCourse`: Creates course
- `createStudent`: Creates student
- `createSubject`: Creates subject
- `cleanDatabase`: Truncates all tables
- `seedBasicFixtures`: Seeds basic test data

#### Test Documentation

**File: `tests/README.md`**

Comprehensive documentation covering:
- Database configuration
- Environment variables
- Property-based testing configuration
- Data generators usage
- Database helpers
- Running tests
- Test structure
- Troubleshooting
- Best practices
- Coverage goals

## Test Execution Configuration

### Minimum Iterations

All property-based tests run with **minimum 100 iterations**:

```typescript
await fc.assert(
  fc.asyncProperty(/* ... */),
  { numRuns: 100 }
);
```

### Timeouts

- **Test timeout**: 60 seconds (jest.config.js)
- **Database init**: 30 seconds (tests/setup.ts)
- **Database cleanup**: 10 seconds per test (tests/setup.ts)

### Database

- **Type**: PostgreSQL
- **Isolation**: Each test starts with clean database
- **Cleanup**: Automatic TRUNCATE CASCADE before each test
- **Connection**: Configured via environment variables

## Usage Examples

### Using Generators in Tests

```typescript
import * as fc from 'fast-check';
import { arbitraryValidUser, arbitraryNotificationContent } from './generators';

test('Property: Notification content is preserved', async () => {
  await fc.assert(
    fc.asyncProperty(
      arbitraryValidUser(),
      arbitraryNotificationContent(),
      async (user, content) => {
        // Test implementation
      }
    ),
    { numRuns: 100 }
  );
});
```

### Using Database Helpers

```typescript
import { createTeacher, createCourse, cleanDatabase } from '../helpers/database.helper';

test('Some test', async () => {
  // Create test data
  const teacher = await createTeacher({
    username: 'test_teacher',
    password: 'password123',
    fullName: 'Test Teacher',
    email: 'teacher@test.com'
  });
  
  // Test implementation
  
  // Cleanup happens automatically in beforeEach
});
```

## Validation Tests

Created `tests/property/generators.test.ts` to validate all generators:
- Verifies data constraints (length, format, range)
- Runs 100 iterations per generator
- Ensures generated data meets domain requirements

## Files Created/Modified

### Created Files
1. `tests/property/generators.ts` - Data generators
2. `tests/helpers/database.helper.ts` - Database helper functions
3. `tests/README.md` - Test environment documentation
4. `tests/property/generators.test.ts` - Generator validation tests
5. `docs/task-11-pbt-generators-setup.md` - This document

### Modified Files
1. `tests/setup.ts` - Added database initialization and cleanup
2. `jest.config.js` - Extended timeout and added setup file

## Running Tests

```bash
# Run all tests
npm test

# Run only property-based tests
npm run test:pbt

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage

# Run generator validation tests
npm test -- generators.test.ts
```

## Environment Setup

### Required Environment Variables

Create `.env` file with:

```
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=agenda_escolar_test
NODE_ENV=test
```

### Database Setup

```bash
# Create test database
createdb agenda_escolar_test

# Run migrations (if needed)
npm run migration:run
```

## Design Compliance

This implementation follows the design document specifications:

✓ **Generators**: All required generators implemented (arbitraryValidUser, arbitraryNotificationContent, arbitraryDate, arbitraryParentList, arbitraryMonthYear, arbitraryStudent, arbitraryTeacher, arbitrarySubject, arbitraryCourse)

✓ **Test Environment**: Database configuration with PostgreSQL, cleanup between tests, seeds and fixtures

✓ **Minimum Iterations**: Configured for 100+ iterations per property test

✓ **Reusability**: Generators are modular and reusable across all property tests

✓ **Documentation**: Comprehensive documentation for usage and troubleshooting

## Next Steps

With the generators and test environment configured, the following tasks can now be implemented:

1. Task 12: Write property-based tests for authentication (Properties 1-3)
2. Task 13: Write property-based tests for notifications (Properties 4-10, 17-21)
3. Task 14: Write property-based tests for calendar (Properties 11-13)
4. Task 15: Write property-based tests for academic management (Properties 14-16, 22-24)

All property tests should use the generators from `tests/property/generators.ts` and helpers from `tests/helpers/database.helper.ts`.

## Troubleshooting

### Common Issues

1. **Database connection errors**
   - Verify PostgreSQL is running
   - Check `.env` configuration
   - Ensure test database exists

2. **Timeout errors**
   - Check database performance
   - Verify network connectivity
   - Consider increasing timeout in jest.config.js

3. **Foreign key constraint errors**
   - Verify truncate order in tests/setup.ts
   - Ensure CASCADE is used
   - Check session_replication_role setting

## Conclusion

Task 11 is complete. The property-based testing infrastructure is now ready for implementing the 24 correctness properties defined in the design document. All generators produce valid, realistic data that respects domain constraints, and the test environment ensures proper isolation and cleanup between tests.
