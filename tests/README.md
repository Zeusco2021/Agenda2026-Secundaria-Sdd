# Test Environment Configuration

This document describes the property-based testing environment configuration for the Agenda Escolar application.

## Overview

The test suite uses **fast-check** for property-based testing and **Jest** as the test runner. Tests interact with a PostgreSQL database to ensure realistic integration testing.

## Test Environment Setup

### Database Configuration

- **Database Type**: PostgreSQL (configured via environment variables)
- **Test Database**: Uses the same database as development but with automatic cleanup
- **Isolation**: Each test starts with a clean database state
- **Cleanup Strategy**: TRUNCATE CASCADE on all tables before each test

### Environment Variables

Configure the test database using these environment variables (in `.env` file):

```
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=agenda_escolar_test
NODE_ENV=test
```

**Note**: It's recommended to use a separate test database to avoid affecting development data.

## Property-Based Testing Configuration

### Minimum Iterations

All property-based tests are configured to run with **minimum 100 iterations** per property. This is enforced in individual test files using:

```typescript
await fc.assert(
  fc.asyncProperty(/* ... */),
  { numRuns: 100 }
);
```

### Timeout Configuration

- **Test Timeout**: 60 seconds (configured in `jest.config.js`)
- **Database Initialization**: 30 seconds
- **Database Cleanup**: 10 seconds per test

These extended timeouts accommodate:
- 100+ iterations per property test
- Database operations for each iteration
- Network latency for database connections

## Data Generators

All data generators are located in `tests/property/generators.ts` and include:

### Basic Generators

- **arbitraryValidUser**: Generates valid user data (username, password, role, fullName, email)
- **arbitraryNotificationContent**: Generates notification content (10-1000 characters)
- **arbitraryDate**: Generates dates in range 2020-2030
- **arbitraryMonthYear**: Generates valid month (1-12) and year (2020-2030) combinations

### Entity Generators

- **arbitraryStudent**: Generates student data
- **arbitraryTeacher**: Generates teacher data
- **arbitrarySubject**: Generates subject data
- **arbitraryCourse**: Generates course data
- **arbitraryParentList**: Generates 1-5 parent users
- **arbitraryRelationshipType**: Generates parent-student relationship types

### Generator Design Principles

1. **Uniqueness**: Generators include timestamps and random strings to ensure unique values
2. **Validity**: All generated data matches database constraints (length, format, etc.)
3. **Realism**: Generated data resembles real-world data (proper names, valid emails, etc.)
4. **Constraints**: Generators respect domain constraints (e.g., month 1-12, password min 8 chars)

## Database Helpers

Helper functions in `tests/helpers/database.helper.ts` provide:

- **createTeacher**: Creates a teacher with hashed password
- **createParent**: Creates a parent with hashed password
- **createCourse**: Creates a course
- **createStudent**: Creates a student
- **createSubject**: Creates a subject
- **cleanDatabase**: Truncates all tables
- **seedBasicFixtures**: Seeds database with basic test data

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Only Property-Based Tests
```bash
npm run test:pbt
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

## Test Structure

### Property Test Format

Each property test follows this structure:

```typescript
/**
 * **Validates: Requirements X.Y**
 * 
 * Feature: agenda-escolar-padres-maestros, Property N: [Property Description]
 * 
 * Property: [Detailed property statement]
 */
test('Property N: [Property Name]', async () => {
  await fc.assert(
    fc.asyncProperty(
      arbitraryGenerator(),
      async (data) => {
        // Test implementation
      }
    ),
    { numRuns: 100 }
  );
}, 60000); // 60 second timeout
```

### Test Isolation

Each test must:
1. Create its own test data
2. Clean up after itself (or rely on beforeEach cleanup)
3. Not depend on other tests
4. Not share state between iterations

## Troubleshooting

### Database Connection Issues

If tests fail with database connection errors:
1. Verify PostgreSQL is running
2. Check environment variables in `.env`
3. Ensure test database exists: `createdb agenda_escolar_test`
4. Verify database user has proper permissions

### Timeout Issues

If tests timeout:
1. Check database performance
2. Verify network connectivity to database
3. Consider increasing timeout in `jest.config.js`
4. Reduce `numRuns` temporarily for debugging

### Foreign Key Constraint Errors

If cleanup fails with foreign key errors:
1. Verify truncate order in `tests/setup.ts`
2. Ensure CASCADE is used in truncate statements
3. Check that `session_replication_role` is properly set

## Best Practices

1. **Always use generators**: Don't create test data manually
2. **Test isolation**: Each test should be independent
3. **Meaningful properties**: Test universal truths, not specific examples
4. **Cleanup**: Always clean up created resources
5. **Timeouts**: Use appropriate timeouts for database operations
6. **Error handling**: Handle database errors gracefully in tests
7. **Documentation**: Document what each property tests

## Coverage Goals

- **Lines**: 80% minimum
- **Branches**: 75% minimum
- **Functions**: 90% minimum
- **Statements**: 80% minimum

Critical modules (authentication, authorization) should aim for 100% coverage.
