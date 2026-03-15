# Task 10.3: Authorization Validations Implementation

## Overview
Implemented comprehensive resource-level authorization checks to ensure users can only access resources they own or have permission to access. This prevents privilege escalation and unauthorized data access.

## Implementation Summary

### 1. Authorization Middleware (`src/middleware/authorization.middleware.ts`)

Created specialized authorization middleware functions that validate resource-level access:

#### Teacher Authorization
- **`authorizeTeacherSelf()`**: Validates teachers can only access their own teacher resources
  - Checks if teacherId in route matches authenticated user's ID
  - Prevents teachers from accessing other teachers' resources

- **`authorizeTeacherSubject()`**: Validates teachers own the specified subject
  - Queries database to verify subject belongs to authenticated teacher
  - Returns 404 if subject doesn't exist, 403 if unauthorized

- **`authorizeTeacherStudent()`**: Validates teachers can send notifications about specific students
  - Verifies subject belongs to teacher
  - Verifies teacher teaches that subject in the student's course
  - Prevents teachers from sending notifications about students they don't teach

- **`authorizeTeacherNotification()`**: Validates teachers own the notification they're accessing
  - Checks if notification was sent by authenticated teacher
  - Used for viewing notification confirmation status

#### Parent Authorization
- **`authorizeParentSelf()`**: Validates parents can only access their own parent resources
  - Checks if parentId in route matches authenticated user's ID
  - Prevents parents from accessing other parents' resources

- **`authorizeParentStudent()`**: Validates parents can only access their own children
  - Queries student_parents table to verify relationship
  - Returns 403 if parent is not associated with the student

- **`authorizeParentNotification()`**: Validates parents can only confirm notifications they received
  - Verifies parent is accessing their own notifications
  - Verifies parent is a recipient of the notification (checks read_confirmations table)
  - Prevents parents from confirming notifications for other parents

### 2. Authorization Helper Middleware (`src/middleware/authorization.middleware.helper.ts`)

Created helper middleware for complex authorization scenarios:

- **`authorizeStudentAccess()`**: Handles student access for both teachers and parents
  - **For Parents**: Validates parent-child relationship via student_parents table
  - **For Teachers**: Validates teacher teaches at least one subject in student's course
  - Provides flexible authorization based on user role

### 3. Route Updates

#### Notification Routes (`src/routes/notification.routes.ts`)
Updated all notification endpoints with appropriate authorization:

- **POST `/api/teachers/:teacherId/notifications`**
  - Added `authorizeTeacherSelf()` - ensures teacher creates notifications as themselves
  - Added `authorizeTeacherStudent()` - ensures teacher can send notifications about the student

- **GET `/api/teachers/:teacherId/notifications`**
  - Added `authorizeTeacherSelf()` - ensures teacher only views their own notifications

- **GET `/api/parents/:parentId/notifications`**
  - Added `authorizeParentSelf()` - ensures parent only views their own notifications

- **POST `/api/notifications/:notificationId/confirm`**
  - Added `authorizeParentNotification()` - ensures parent is recipient of notification

- **GET `/api/notifications/:notificationId/status`**
  - Added `authorizeTeacherNotification()` - ensures teacher owns the notification

#### Academic Routes (`src/routes/academic.routes.ts`)
Updated academic endpoints with appropriate authorization:

- **GET `/api/students/:studentId`**
  - Added `authorizeStudentAccess()` - allows both teachers and parents with proper authorization

- **GET `/api/students/:studentId/parents`**
  - Added `authorizeStudentAccess()` - allows both teachers and parents with proper authorization

- **GET `/api/teachers/:teacherId/subjects`**
  - Added `authorize([Role.TEACHER])` - role-based authorization
  - Added `authorizeTeacherSelf()` - ensures teacher only views their own subjects

- **GET `/api/teachers/:teacherId/students`**
  - Added `authorize([Role.TEACHER])` - role-based authorization
  - Added `authorizeTeacherSelf()` - ensures teacher only views their own students

### 4. Removed Inline Authorization Checks

Replaced inline authorization checks in route handlers with middleware:
- Removed manual `req.user?.userId !== teacherId` checks
- Removed manual `req.user?.userId !== parentId` checks
- Centralized authorization logic in reusable middleware

## Security Improvements

### 1. Prevents Privilege Escalation
- Teachers cannot access other teachers' resources (subjects, students, notifications)
- Parents cannot access other parents' resources (notifications, children)
- Users cannot impersonate other users by manipulating route parameters

### 2. Validates Resource Ownership
- All resource access is validated against database records
- Checks actual relationships (teacher-subject, parent-student, teacher-student via courses)
- Prevents unauthorized access even if user knows resource IDs

### 3. Validates Notification Permissions
- Teachers can only send notifications about students they teach
- Parents can only confirm notifications they received
- Teachers can only view confirmation status for their own notifications

### 4. Validates Student Access
- Teachers can only access students in courses they teach
- Parents can only access their own children
- Flexible authorization based on user role

## Testing

### Unit Tests (`tests/unit/authorization.middleware.test.ts`)

Created comprehensive unit tests covering all authorization scenarios:

#### Test Coverage
- **authorizeTeacherSelf**: 4 test cases
  - Allow teacher to access own resources
  - Deny teacher accessing another teacher's resources
  - Deny parent accessing teacher resources
  - Deny unauthenticated access

- **authorizeParentSelf**: 3 test cases
  - Allow parent to access own resources
  - Deny parent accessing another parent's resources
  - Deny teacher accessing parent resources

- **authorizeTeacherSubject**: 3 test cases
  - Allow teacher to access own subject
  - Deny teacher accessing another teacher's subject
  - Return 404 if subject not found

- **authorizeTeacherStudent**: 3 test cases
  - Allow teacher to send notification about their student
  - Deny teacher sending notification for subject they don't teach
  - Deny teacher sending notification for course they don't teach

- **authorizeParentNotification**: 3 test cases
  - Allow parent to confirm their own notification
  - Deny parent confirming another parent's notification
  - Deny parent confirming notification they're not recipient of

- **authorizeTeacherNotification**: 3 test cases
  - Allow teacher to access own notification
  - Deny teacher accessing another teacher's notification
  - Return 404 if notification not found

- **authorizeParentStudent**: 2 test cases
  - Allow parent to access their own child
  - Deny parent accessing another parent's child

- **authorizeStudentAccess**: 4 test cases
  - Allow parent to access their child
  - Allow teacher to access student they teach
  - Deny teacher accessing student they don't teach
  - Deny parent accessing another parent's child

**Total: 25 test cases** covering all authorization scenarios

## Requirements Validation

This implementation validates the following requirements:

### Requirement 1.3: Role-Based Access Control
- ✅ System distinguishes between TEACHER and PARENT roles
- ✅ Each role has appropriate permissions

### Requirement 2.2: Notification Creation Authorization
- ✅ Teachers can only send notifications about students they teach
- ✅ Validates teacher-subject-course relationships

### Requirement 3.1: Notification Access Authorization
- ✅ Parents can only access notifications for their children
- ✅ Validates parent-student relationships

## Error Responses

All authorization middleware returns consistent error responses:

### 401 Unauthorized
```json
{
  "error": {
    "code": "NOT_AUTHENTICATED",
    "message": "User must be authenticated",
    "timestamp": "2024-01-15T10:30:00Z",
    "path": "/api/endpoint"
  }
}
```

### 403 Forbidden
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You can only access your own resources",
    "timestamp": "2024-01-15T10:30:00Z",
    "path": "/api/endpoint"
  }
}
```

### 404 Not Found
```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Resource not found",
    "timestamp": "2024-01-15T10:30:00Z",
    "path": "/api/endpoint"
  }
}
```

## Files Created/Modified

### Created
- `src/middleware/authorization.middleware.ts` - Main authorization middleware
- `src/middleware/authorization.middleware.helper.ts` - Helper authorization middleware
- `tests/unit/authorization.middleware.test.ts` - Comprehensive unit tests
- `docs/task-10.3-authorization-implementation.md` - This documentation

### Modified
- `src/routes/notification.routes.ts` - Added authorization middleware to all endpoints
- `src/routes/academic.routes.ts` - Added authorization middleware to teacher and student endpoints

## Next Steps

1. Run integration tests to verify authorization works end-to-end
2. Test with real database to ensure queries perform well
3. Consider adding authorization audit logging for security monitoring
4. Review and update API documentation to reflect authorization requirements

## Conclusion

Task 10.3 successfully implements comprehensive authorization validations that:
- Prevent privilege escalation
- Validate resource ownership
- Ensure teachers only access their own resources
- Ensure parents only access their children's information
- Provide clear, consistent error messages
- Are thoroughly tested with 25 unit test cases

The implementation follows security best practices and provides a solid foundation for secure multi-tenant access control in the school agenda application.
