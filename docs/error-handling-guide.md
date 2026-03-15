# Error Handling Guide

This guide explains how to use the centralized error handling system in the Agenda Escolar application.

## Overview

The application uses a centralized error handling middleware that:
- Catches all errors thrown in route handlers
- Maps error types to appropriate HTTP status codes
- Formats errors consistently
- Logs errors with context for debugging
- Handles both expected (operational) and unexpected errors

## Error Response Format

All error responses follow this consistent format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      "field": "additional context"
    },
    "timestamp": "2024-01-15T10:30:00.000Z",
    "path": "/api/endpoint"
  }
}
```

## Available Error Classes

### ValidationError (400 Bad Request)
Use for invalid input data, missing required fields, or format errors.

```typescript
import { ValidationError } from '../middleware';

// Simple validation error
throw new ValidationError('Email is required');

// With details
throw new ValidationError('Invalid input data', {
  field: 'email',
  reason: 'Invalid email format'
});
```

### AuthenticationError (401 Unauthorized)
Use when authentication fails or is required.

```typescript
import { AuthenticationError } from '../middleware';

// Simple authentication error
throw new AuthenticationError('Invalid credentials');

// With details
throw new AuthenticationError('Token expired', {
  expiredAt: '2024-01-15T10:00:00Z'
});
```

### AuthorizationError (403 Forbidden)
Use when a user doesn't have permission to access a resource.

```typescript
import { AuthorizationError } from '../middleware';

// Simple authorization error
throw new AuthorizationError('Access denied');

// With details
throw new AuthorizationError('Insufficient permissions', {
  required: 'TEACHER',
  actual: 'PARENT'
});
```

### NotFoundError (404 Not Found)
Use when a requested resource doesn't exist.

```typescript
import { NotFoundError } from '../middleware';

// Simple not found
throw new NotFoundError('User');

// With identifier
throw new NotFoundError('Notification', notificationId);
```

### ConflictError (409 Conflict)
Use for duplicate resources or state conflicts.

```typescript
import { ConflictError } from '../middleware';

// Simple conflict
throw new ConflictError('Username already exists');

// With details
throw new ConflictError('Duplicate entry', {
  field: 'username',
  value: 'john_doe'
});
```

### InternalError (500 Internal Server Error)
Use for unexpected server errors.

```typescript
import { InternalError } from '../middleware';

// Simple internal error
throw new InternalError('Database query failed');

// With details
throw new InternalError('Unexpected error', {
  operation: 'createNotification',
  error: err.message
});
```

### ServiceUnavailableError (503 Service Unavailable)
Use when external services or database are unavailable.

```typescript
import { ServiceUnavailableError } from '../middleware';

throw new ServiceUnavailableError('Database connection failed');
```

## Usage Examples

### In Route Handlers

```typescript
import { Request, Response, NextFunction } from 'express';
import { NotFoundError, ValidationError } from '../middleware';

export const getNotification = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    // Validate input
    if (!id) {
      throw new ValidationError('Notification ID is required');
    }

    // Find notification
    const notification = await notificationService.findById(id);
    
    if (!notification) {
      throw new NotFoundError('Notification', id);
    }

    res.json(notification);
  } catch (error) {
    // Pass error to error handling middleware
    next(error);
  }
};
```

### In Service Layer

```typescript
import { NotFoundError, ValidationError, InternalError } from '../middleware';

export class NotificationService {
  async createNotification(data: NotificationCreate): Promise<Notification> {
    // Validate teacher exists
    const teacher = await this.teacherRepository.findOne({ where: { id: data.teacherId } });
    if (!teacher) {
      throw new NotFoundError('Teacher', data.teacherId);
    }

    // Validate parents exist
    const parents = await this.parentRepository.findByIds(data.parentIds);
    if (parents.length !== data.parentIds.length) {
      throw new ValidationError('One or more parents not found', {
        expected: data.parentIds.length,
        found: parents.length
      });
    }

    try {
      // Create notification
      const notification = await this.notificationRepository.save({
        ...data,
        sentAt: new Date()
      });

      return notification;
    } catch (error) {
      throw new InternalError('Failed to create notification', {
        error: error.message
      });
    }
  }
}
```

### In Authentication Middleware

```typescript
import { Request, Response, NextFunction } from 'express';
import { AuthenticationError } from '../middleware';

export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    throw new AuthenticationError('No token provided');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    (req as any).user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthenticationError('Token has expired');
    }
    throw new AuthenticationError('Invalid token');
  }
};
```

## Error Logging

The error middleware automatically logs errors with different levels based on severity:

### Server Errors (5xx)
Logged with `console.error` including full stack trace:
```
❌ Server Error: {
  timestamp: "2024-01-15T10:30:00.000Z",
  method: "POST",
  path: "/api/notifications",
  statusCode: 500,
  isOperational: true,
  userId: "user-123",
  ip: "127.0.0.1",
  userAgent: "Mozilla/5.0...",
  error: {
    name: "InternalError",
    message: "Database query failed",
    code: "INTERNAL_ERROR",
    stack: "..."
  }
}
```

### Client Errors (4xx)
Logged with `console.warn` without stack trace:
```
⚠️  Client Error: {
  timestamp: "2024-01-15T10:30:00.000Z",
  method: "GET",
  path: "/api/notifications/123",
  statusCode: 404,
  isOperational: true,
  error: {
    name: "NotFoundError",
    message: "Notification with identifier '123' not found",
    code: "NOT_FOUND"
  }
}
```

## Best Practices

1. **Use specific error classes**: Choose the most appropriate error class for each situation
2. **Provide helpful messages**: Error messages should be clear and actionable
3. **Include details**: Add context in the details field to help with debugging
4. **Don't expose sensitive data**: Never include passwords, tokens, or sensitive information in error messages
5. **Let middleware handle it**: Always pass errors to `next(error)` in route handlers
6. **Validate early**: Check inputs and throw validation errors before processing
7. **Use try-catch**: Wrap database operations and external calls in try-catch blocks

## Migration from Old Error Handling

If you have existing code using generic `Error` objects:

### Before
```typescript
throw new Error('User not found');
```

### After
```typescript
throw new NotFoundError('User', userId);
```

### Before
```typescript
const error: any = new Error('Invalid credentials');
error.statusCode = 401;
throw error;
```

### After
```typescript
throw new AuthenticationError('Invalid credentials');
```

## Testing Error Handling

When writing tests, you can verify error responses:

```typescript
import request from 'supertest';
import app from '../app';

describe('GET /api/notifications/:id', () => {
  it('should return 404 when notification not found', async () => {
    const response = await request(app)
      .get('/api/notifications/invalid-id')
      .expect(404);

    expect(response.body.error).toMatchObject({
      code: 'NOT_FOUND',
      message: expect.stringContaining('Notification'),
      timestamp: expect.any(String),
      path: '/api/notifications/invalid-id'
    });
  });
});
```
