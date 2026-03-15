# Task 3: Authentication Module Implementation

## Overview
This document summarizes the implementation of Task 3 from the agenda-escolar-padres-maestros spec: "Implementar módulo de autenticación".

## Completed Sub-tasks

### 3.1 - AuthService Implementation ✅
**File:** `src/modules/auth/auth.service.ts`

Implemented the complete AuthService with the following methods:

- **login(credentials)**: Authenticates users (teachers or parents) and returns JWT token
  - Searches for user in both Teacher and Parent tables
  - Validates password using bcrypt
  - Returns AuthToken with JWT, expiration date, userId, and role
  - Throws error for invalid credentials

- **validateToken(token)**: Validates JWT tokens and returns user information
  - Checks if token is blacklisted (revoked)
  - Verifies JWT signature and expiration
  - Returns UserInfo with userId, username, role, and fullName
  - Throws specific errors for expired, invalid, or revoked tokens

- **logout(token)**: Revokes tokens by adding them to blacklist
  - Implements token revocation using in-memory Set
  - Idempotent operation (can logout multiple times)

- **hasRole(userId, role)**: Checks if a user has a specific role
  - Queries Teacher or Parent table based on role
  - Returns boolean indicating if user has the role

- **hashPassword(password)**: Hashes passwords using bcrypt
  - Uses 10 salt rounds
  - Returns bcrypt hash string

**Features:**
- JWT token generation with configurable expiration (default 24h)
- Password hashing with bcrypt (10 salt rounds)
- Token blacklist for revocation (in-memory, can be replaced with Redis in production)
- Role-based authentication (TEACHER/PARENT)
- Comprehensive error handling

### 3.5 - Authentication and Authorization Middleware ✅
**File:** `src/middleware/auth.middleware.ts`

Implemented two middleware functions:

- **authenticate**: Validates JWT tokens from Authorization header
  - Expects "Bearer <token>" format
  - Validates token using AuthService
  - Attaches user info to req.user
  - Returns 401 for missing, invalid, or expired tokens
  - Extends Express Request type to include user property

- **authorize(roles)**: Checks if authenticated user has required role
  - Must be used after authenticate middleware
  - Accepts array of allowed roles
  - Returns 403 if user doesn't have required role
  - Returns 401 if user is not authenticated

**Error Responses:**
- 401 for authentication failures (NO_TOKEN, INVALID_TOKEN_FORMAT, AUTHENTICATION_FAILED, NOT_AUTHENTICATED)
- 403 for authorization failures (INSUFFICIENT_PERMISSIONS)

### 3.6 - Authentication REST Endpoints ✅
**File:** `src/routes/auth.routes.ts`

Implemented three authentication endpoints:

- **POST /api/auth/login**: User login
  - Accepts username and password in request body
  - Returns JWT token, expiresAt, userId, and role
  - Returns 400 for missing credentials
  - Returns 401 for invalid credentials
  - Returns 500 for server errors

- **POST /api/auth/logout**: User logout
  - Requires authentication (Bearer token)
  - Revokes the current token
  - Returns success message
  - Returns 400 if no token provided

- **GET /api/auth/validate**: Validate current token
  - Requires authentication (Bearer token)
  - Returns validation status and user information
  - Returns 401 if token is invalid

**Integration:**
- Routes mounted at `/api/auth` in main application (src/index.ts)
- Error handling middleware applied globally

## Testing

### Unit Tests
**File:** `tests/unit/auth.service.simple.test.ts`

Implemented unit tests covering:
- Password hashing (3 tests)
  - Hash generation
  - Different hashes for same password
  - Valid bcrypt hash verification
- Token validation (2 tests)
  - Invalid token rejection
  - Empty token rejection
- Logout functionality (2 tests)
  - Successful logout
  - Token revocation after logout

**Test Results:** ✅ All 7 tests passing

## Configuration

### Environment Variables
Required in `.env` file (see `.env.example`):
```
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=24h
```

### Dependencies Used
- `jsonwebtoken`: JWT token generation and validation
- `bcrypt`: Password hashing
- `express`: Web framework
- `typeorm`: Database ORM

## API Documentation

### Login
```
POST /api/auth/login
Content-Type: application/json

{
  "username": "teacher1",
  "password": "password123"
}

Response 200:
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresAt": "2024-01-16T10:30:00Z",
  "userId": "uuid-here",
  "role": "TEACHER"
}
```

### Logout
```
POST /api/auth/logout
Authorization: Bearer <token>

Response 200:
{
  "message": "Logged out successfully"
}
```

### Validate Token
```
GET /api/auth/validate
Authorization: Bearer <token>

Response 200:
{
  "valid": true,
  "user": {
    "userId": "uuid-here",
    "username": "teacher1",
    "role": "TEACHER",
    "fullName": "John Teacher"
  }
}
```

## Security Considerations

1. **Password Security**: Passwords are hashed using bcrypt with 10 salt rounds
2. **Token Security**: JWT tokens are signed with a secret key
3. **Token Revocation**: Logout adds tokens to a blacklist
4. **Error Messages**: Generic error messages to prevent user enumeration
5. **Authorization**: Role-based access control with middleware

## Production Recommendations

1. **Token Blacklist**: Replace in-memory Set with Redis for distributed systems
2. **JWT Secret**: Use strong, randomly generated secret in production
3. **Token Expiration**: Consider shorter expiration times for sensitive operations
4. **Rate Limiting**: Add rate limiting to login endpoint to prevent brute force attacks
5. **HTTPS**: Always use HTTPS in production to protect tokens in transit
6. **Refresh Tokens**: Consider implementing refresh tokens for better UX

## Requirements Validated

This implementation validates the following requirements from the spec:
- **Requirement 1.1**: Valid credentials authentication with role-based access
- **Requirement 1.3**: Role distinction (TEACHER/PARENT)
- **Requirement 1.4**: Logout and token revocation

## Next Steps

The authentication module is now complete and ready for integration with other modules:
- Notification module can use authenticate/authorize middleware
- Academic module can use authenticate/authorize middleware
- Calendar module can use authenticate/authorize middleware

Optional property-based tests (tasks 3.2, 3.3, 3.4) were skipped as requested.
