# Input Validation Implementation Guide

## Overview

This document describes the comprehensive input validation system implemented for the Agenda Escolar application. The validation system provides defense-in-depth security and data integrity across all API endpoints.

## Implementation Summary

### Task 10.2: Input Validation

**Completed Features:**
1. ✅ Data format validation (emails, dates, UUIDs)
2. ✅ Required field validation for all endpoints
3. ✅ Value range validation (months 1-12, years 2000-2100)
4. ✅ Referential integrity validation (entity existence checks)
5. ✅ SQL injection prevention
6. ✅ XSS attack prevention

## Architecture

### Validation Layers

The validation system implements multiple layers of protection:

```
┌─────────────────────────────────────────┐
│         Request Input                    │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│   Layer 1: Format Validation            │
│   - Email, UUID, Date formats           │
│   - String length, Array size           │
│   - Number ranges                       │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│   Layer 2: Security Validation          │
│   - SQL injection detection             │
│   - XSS pattern detection               │
│   - Input sanitization                  │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│   Layer 3: Referential Integrity        │
│   - Entity existence checks             │
│   - Relationship validation             │
│   - Business rule enforcement           │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│   Business Logic Processing             │
└─────────────────────────────────────────┘
```

## Components

### 1. Validation Middleware (`validation.middleware.ts`)

Provides format and security validation functions.

#### Format Validators

**Email Validation:**
```typescript
isValidEmail(email: string): boolean
```
- RFC 5322 compliant
- Maximum length: 255 characters
- Validates domain structure

**UUID Validation:**
```typescript
isValidUUID(uuid: string): boolean
```
- UUID v4 format
- Case-insensitive
- Validates structure with dashes

**Date Validation:**
```typescript
isValidDateString(dateStr: string): boolean  // YYYY-MM-DD
isValidISODateTime(dateStr: string): boolean // ISO 8601
```
- Validates actual date existence (no Feb 30)
- Handles leap years correctly
- Timezone-aware parsing

**Range Validation:**
```typescript
isValidYear(year: number): boolean    // 2000-2100
isValidMonth(month: number): boolean  // 1-12
```

#### Security Validators

**SQL Injection Detection:**
```typescript
containsSQLInjection(input: string): boolean
```
Detects patterns like:
- SQL keywords (SELECT, DROP, UNION, etc.)
- Comment markers (--, /*, */)
- Quote manipulation patterns
- Stored procedure calls (xp_, sp_)

**XSS Detection:**
```typescript
containsXSS(input: string): boolean
```
Detects patterns like:
- `<script>` tags
- `<iframe>` tags
- `javascript:` protocol
- Event handlers (onclick, onerror, etc.)
- `<embed>` and `<object>` tags

**Input Sanitization:**
```typescript
sanitizeString(input: string): string
```
- Removes null bytes
- Trims whitespace
- Preserves valid content

#### Middleware Factories

**Required Fields:**
```typescript
validateRequiredFields(fields: string[])
```
Validates that specified fields exist and are not empty.

**UUID Parameters:**
```typescript
validateUUIDParam(paramName: string)
```
Validates route parameters are valid UUIDs.

**Array Validation:**
```typescript
validateArrayField(fieldName: string, options?: {
  minLength?: number;
  maxLength?: number;
})
```

**String Length:**
```typescript
validateStringLength(fieldName: string, options: {
  minLength?: number;
  maxLength?: number;
})
```

**Number Range:**
```typescript
validateNumberRange(fieldName: string, options: {
  min?: number;
  max?: number;
  integer?: boolean;
})
```

**Content Validation:**
```typescript
validateAndSanitizeContent(fieldName: string)
```
Combines SQL injection, XSS detection, and sanitization.

**Date Range Queries:**
```typescript
validateDateRangeQuery()
```
Validates startDate and endDate query parameters.

**Year/Month Parameters:**
```typescript
validateYearMonthParams()
```
Validates calendar route parameters.

### 2. Referential Integrity Middleware (`referential-integrity.middleware.ts`)

Validates that referenced entities exist in the database.

#### Entity Validators

**Teacher Validation:**
```typescript
validateTeacherExists(paramName: string = 'teacherId')
```

**Parent Validation:**
```typescript
validateParentExists(paramName: string = 'parentId')
```

**Student Validation:**
```typescript
validateStudentExists(paramName: string = 'studentId')
```

**Subject Validation:**
```typescript
validateSubjectExists(paramName: string = 'subjectId')
```

**Course Validation:**
```typescript
validateCourseExists(paramName: string = 'courseId')
```

**Notification Validation:**
```typescript
validateNotificationExists(paramName: string = 'notificationId')
```

#### Relationship Validators

**Multiple Parent IDs:**
```typescript
validateParentIdsExist()
```
Validates all parent IDs in an array exist.

**Subject-Teacher Relationship:**
```typescript
validateSubjectBelongsToTeacher()
```
Ensures a subject is taught by the specified teacher.

**Student-Course Relationship:**
```typescript
validateStudentBelongsToCourse()
```
Ensures a student belongs to the specified course.

**Parent-Student Association:**
```typescript
validateParentsAssociatedWithStudent()
```
Ensures all parents are associated with the student.

#### Composite Validators

**Notification Creation:**
```typescript
validateNotificationReferentialIntegrity()
```
Combines all referential integrity checks for notification creation:
- Subject exists
- Student exists
- Course exists
- All parent IDs exist
- Subject belongs to teacher
- Student belongs to course
- Parents are associated with student

## Usage Examples

### Example 1: Notification Creation Endpoint

```typescript
router.post(
  '/teachers/:teacherId/notifications',
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('teacherId'),
  ...validateNotificationCreation(),
  ...validateNotificationReferentialIntegrity(),
  async (req: Request, res: Response) => {
    // All validation passed - safe to process
    const notification = await notificationService.createNotification(req.body);
    res.status(201).json(notification);
  }
);
```

**Validations Applied:**
1. UUID format for teacherId
2. Required fields: subjectId, studentId, courseId, content, parentIds
3. Array validation: parentIds (1-10 items)
4. String length: content (10-5000 chars)
5. Security: SQL injection and XSS detection
6. Referential integrity: All entities exist
7. Business rules: Relationships are valid

### Example 2: Calendar Month Endpoint

```typescript
router.get(
  '/calendar/:year/:month',
  authenticate,
  validateYearMonthParams(),
  async (req: Request, res: Response) => {
    const year = parseInt(req.params.year, 10);
    const month = parseInt(req.params.month, 10);
    const calendar = await calendarService.getMonthCalendar(year, month);
    res.json(calendar);
  }
);
```

**Validations Applied:**
1. Year is a number between 2000-2100
2. Month is a number between 1-12

### Example 3: Date Range Query

```typescript
router.get(
  '/teachers/:teacherId/notifications',
  authenticate,
  authorize([Role.TEACHER]),
  validateUUIDParam('teacherId'),
  validateDateRangeQuery(),
  async (req: Request, res: Response) => {
    const filters = buildFilters(req.query);
    const notifications = await notificationService.getNotificationsByTeacher(
      req.params.teacherId,
      filters
    );
    res.json(notifications);
  }
);
```

**Validations Applied:**
1. UUID format for teacherId
2. ISO 8601 datetime format for startDate and endDate
3. startDate is before or equal to endDate

## Error Handling

All validation errors throw `ValidationError` which is caught by the centralized error handler:

```typescript
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Descriptive error message",
    "details": {
      "field": "fieldName",
      "reason": "specific reason"
    },
    "timestamp": "2024-01-15T10:30:00Z",
    "path": "/api/endpoint"
  }
}
```

## Security Considerations

### SQL Injection Prevention

**Primary Defense:** Parameterized queries (TypeORM)
```typescript
// TypeORM automatically uses parameterized queries
await repository.findOne({ where: { id: userId } });
```

**Secondary Defense:** Input validation
```typescript
// Detect and reject suspicious patterns
if (containsSQLInjection(input)) {
  throw new ValidationError('Input contains dangerous SQL patterns');
}
```

### XSS Prevention

**Primary Defense:** Content Security Policy headers (to be implemented)

**Secondary Defense:** Input validation
```typescript
// Detect and reject XSS patterns
if (containsXSS(input)) {
  throw new ValidationError('Input contains dangerous script content');
}
```

**Tertiary Defense:** Output encoding (client-side responsibility)

### Defense in Depth

The validation system implements multiple layers:
1. **Format validation** - Reject malformed input early
2. **Security validation** - Detect attack patterns
3. **Sanitization** - Clean input before processing
4. **Parameterized queries** - Prevent SQL injection at database level
5. **Error handling** - Don't leak sensitive information

## Testing

Comprehensive unit tests cover:
- ✅ Format validators (email, UUID, dates)
- ✅ Security validators (SQL injection, XSS)
- ✅ Middleware functions (required fields, ranges, etc.)
- ✅ Edge cases (empty strings, null values, boundary values)
- ✅ Error conditions

Run tests:
```bash
npm test -- validation.middleware.test.ts
```

## Performance Considerations

### Validation Order

Validations are ordered by cost:
1. **Format checks** (fast, regex-based)
2. **Security checks** (fast, pattern matching)
3. **Database checks** (slower, I/O bound)

### Caching

Entity existence checks could be cached for frequently accessed entities:
```typescript
// Future optimization
const cachedEntity = await cache.get(`teacher:${teacherId}`);
if (!cachedEntity) {
  const entity = await repository.findOne({ where: { id: teacherId } });
  await cache.set(`teacher:${teacherId}`, entity, TTL);
}
```

## Maintenance

### Adding New Validators

1. **Create validator function** in `validation.middleware.ts`
2. **Add unit tests** in `validation.middleware.test.ts`
3. **Apply to routes** where needed
4. **Update documentation**

Example:
```typescript
// 1. Create validator
export function validatePhoneNumber(fieldName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const phone = req.body[fieldName];
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    
    if (!phoneRegex.test(phone)) {
      throw new ValidationError(`Invalid phone number format for ${fieldName}`);
    }
    
    next();
  };
}

// 2. Add tests
describe('validatePhoneNumber', () => {
  it('should validate international phone numbers', () => {
    // Test implementation
  });
});

// 3. Apply to route
router.post('/users', validatePhoneNumber('phone'), handler);
```

### Updating Validation Rules

When business requirements change:
1. Update validator function
2. Update tests
3. Update documentation
4. Communicate changes to API consumers

## Best Practices

### DO:
✅ Validate all user input
✅ Use specific error messages
✅ Sanitize input before processing
✅ Validate at multiple layers
✅ Test edge cases thoroughly
✅ Log validation failures for monitoring

### DON'T:
❌ Trust client-side validation alone
❌ Expose internal error details
❌ Skip validation for "trusted" sources
❌ Use blacklists instead of whitelists
❌ Validate after processing
❌ Ignore validation errors

## Future Enhancements

1. **Rate Limiting:** Add request rate limiting per IP/user
2. **Input Normalization:** Normalize Unicode characters
3. **Schema Validation:** Use JSON Schema for complex objects
4. **Async Validation:** Batch database checks for better performance
5. **Validation Metrics:** Track validation failures for security monitoring
6. **Custom Validators:** Plugin system for domain-specific validation

## References

- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- [OWASP SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [OWASP XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [RFC 5322 - Email Format](https://tools.ietf.org/html/rfc5322)
- [RFC 4122 - UUID Format](https://tools.ietf.org/html/rfc4122)
- [ISO 8601 - Date and Time Format](https://www.iso.org/iso-8601-date-and-time-format.html)
