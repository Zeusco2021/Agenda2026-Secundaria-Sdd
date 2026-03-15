# Error Handling Quick Reference

## Import
```typescript
import {
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  InternalError,
  ServiceUnavailableError
} from '../middleware';
```

## Error Classes

| Error Class | Status | Use When |
|------------|--------|----------|
| `ValidationError` | 400 | Invalid input, missing fields, format errors |
| `AuthenticationError` | 401 | Login failed, invalid token, expired token |
| `AuthorizationError` | 403 | User lacks permission for resource |
| `NotFoundError` | 404 | Resource doesn't exist |
| `ConflictError` | 409 | Duplicate resource, state conflict |
| `InternalError` | 500 | Unexpected server error |
| `ServiceUnavailableError` | 503 | Database/service unavailable |

## Quick Examples

### Validation Error
```typescript
if (!email) {
  throw new ValidationError('Email is required');
}

if (!isValidEmail(email)) {
  throw new ValidationError('Invalid email format', { field: 'email' });
}
```

### Authentication Error
```typescript
if (!token) {
  throw new AuthenticationError('No token provided');
}

if (isExpired(token)) {
  throw new AuthenticationError('Token has expired');
}
```

### Authorization Error
```typescript
if (user.role !== 'TEACHER') {
  throw new AuthorizationError('Only teachers can create notifications');
}
```

### Not Found Error
```typescript
const user = await findUser(id);
if (!user) {
  throw new NotFoundError('User', id);
}
```

### Conflict Error
```typescript
const existing = await findByUsername(username);
if (existing) {
  throw new ConflictError('Username already exists', { username });
}
```

### Internal Error
```typescript
try {
  await database.query(sql);
} catch (err) {
  throw new InternalError('Database query failed', { error: err.message });
}
```

## Error Response Format
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": { "field": "value" },
    "timestamp": "2024-01-15T10:30:00.000Z",
    "path": "/api/endpoint"
  }
}
```

## In Route Handlers
```typescript
export const handler = async (req, res, next) => {
  try {
    // Your logic here
    // Throw specific errors as needed
  } catch (error) {
    next(error); // Pass to error middleware
  }
};
```

## Testing Errors
```typescript
it('should return 404 when not found', async () => {
  const response = await request(app)
    .get('/api/resource/invalid')
    .expect(404);
    
  expect(response.body.error.code).toBe('NOT_FOUND');
});
```
