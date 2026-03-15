# Validation Quick Reference

## Common Validation Patterns

### Required Fields
```typescript
validateRequiredFields(['field1', 'field2', 'field3'])
```

### UUID Parameters
```typescript
validateUUIDParam('userId')
```

### Email Validation
```typescript
validateEmail('email')
```

### Date Validation
```typescript
validateDateField('birthDate')
```

### Array Validation
```typescript
validateArrayField('items', { minLength: 1, maxLength: 10 })
```

### String Length
```typescript
validateStringLength('content', { minLength: 10, maxLength: 5000 })
```

### Number Range
```typescript
validateNumberRange('age', { min: 18, max: 100, integer: true })
```

### Content Security
```typescript
validateAndSanitizeContent('message')
```

### Date Range Query
```typescript
validateDateRangeQuery()
```

### Year/Month Parameters
```typescript
validateYearMonthParams()
```

## Referential Integrity

### Entity Existence
```typescript
validateTeacherExists('teacherId')
validateParentExists('parentId')
validateStudentExists('studentId')
validateSubjectExists('subjectId')
validateCourseExists('courseId')
validateNotificationExists('notificationId')
```

### Relationships
```typescript
validateParentIdsExist()
validateSubjectBelongsToTeacher()
validateStudentBelongsToCourse()
validateParentsAssociatedWithStudent()
```

### Composite Validation
```typescript
...validateNotificationCreation()
...validateNotificationReferentialIntegrity()
```

## Route Examples

### POST with Full Validation
```typescript
router.post(
  '/teachers/:teacherId/notifications',
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('teacherId'),
  ...validateNotificationCreation(),
  ...validateNotificationReferentialIntegrity(),
  handler
);
```

### GET with Query Validation
```typescript
router.get(
  '/teachers/:teacherId/notifications',
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('teacherId'),
  validateDateRangeQuery(),
  handler
);
```

### GET with Parameter Validation
```typescript
router.get(
  '/students/:studentId',
  authenticate,
  validateUUIDParam('studentId'),
  validateStudentExists('studentId'),
  handler
);
```

## Format Validators (Direct Use)

```typescript
import {
  isValidEmail,
  isValidUUID,
  isValidDateString,
  isValidISODateTime,
  isValidYear,
  isValidMonth,
  containsSQLInjection,
  containsXSS,
  sanitizeString
} from '../middleware/validation.middleware';

// Use in custom logic
if (!isValidEmail(email)) {
  throw new ValidationError('Invalid email format');
}

if (containsSQLInjection(input)) {
  throw new ValidationError('Dangerous input detected');
}

const clean = sanitizeString(userInput);
```

## Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Field 'email' must be a valid email address",
    "details": {
      "fieldName": "email",
      "value": "invalid-email"
    },
    "timestamp": "2024-01-15T10:30:00Z",
    "path": "/api/users"
  }
}
```

## Validation Checklist

When adding a new endpoint:

- [ ] Validate all route parameters (UUIDs, etc.)
- [ ] Validate all required fields in body
- [ ] Validate data formats (emails, dates, etc.)
- [ ] Validate string lengths
- [ ] Validate array sizes
- [ ] Validate number ranges
- [ ] Check for SQL injection patterns
- [ ] Check for XSS patterns
- [ ] Validate entity existence (referential integrity)
- [ ] Validate relationships between entities
- [ ] Add unit tests for validation
- [ ] Document validation rules
