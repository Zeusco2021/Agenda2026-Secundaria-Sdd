import { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../src/middleware/error.middleware';
import {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  InternalError,
  ServiceUnavailableError
} from '../../src/middleware/errors';

describe('Error Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    // Reset mocks before each test
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      path: '/api/test',
      method: 'GET',
      ip: '127.0.0.1',
      get: jest.fn().mockReturnValue('test-user-agent')
    };

    mockResponse = {
      status: statusMock,
      json: jsonMock
    };

    mockNext = jest.fn();

    // Suppress console output during tests
    jest.spyOn(console, 'error').mockImplementation();
    jest.spyOn(console, 'warn').mockImplementation();
    jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Error Response Format', () => {
    it('should return consistent error format with code, message, details, timestamp, and path', () => {
      const error = new ValidationError('Invalid input', { field: 'email' });

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: { field: 'email' },
          timestamp: expect.any(String),
          path: '/api/test'
        }
      });
    });

    it('should include timestamp in ISO format', () => {
      const error = new NotFoundError('User', '123');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      const response = jsonMock.mock.calls[0][0];
      const timestamp = response.error.timestamp;
      
      // Verify it's a valid ISO timestamp
      expect(new Date(timestamp).toISOString()).toBe(timestamp);
    });

    it('should include request path in error response', () => {
      mockRequest = {
        ...mockRequest,
        path: '/api/notifications/123'
      };
      const error = new NotFoundError('Notification');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      const response = jsonMock.mock.calls[0][0];
      expect(response.error.path).toBe('/api/notifications/123');
    });
  });

  describe('HTTP Status Code Mapping', () => {
    it('should return 400 for ValidationError', () => {
      const error = new ValidationError('Invalid data');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 401 for AuthenticationError', () => {
      const error = new AuthenticationError('Invalid credentials');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('AUTHENTICATION_ERROR');
    });

    it('should return 403 for AuthorizationError', () => {
      const error = new AuthorizationError('Access denied');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('AUTHORIZATION_ERROR');
    });

    it('should return 404 for NotFoundError', () => {
      const error = new NotFoundError('Resource');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('NOT_FOUND');
    });

    it('should return 409 for ConflictError', () => {
      const error = new ConflictError('Resource already exists');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(409);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('CONFLICT_ERROR');
    });

    it('should return 500 for InternalError', () => {
      const error = new InternalError('Database error');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('INTERNAL_ERROR');
    });

    it('should return 503 for ServiceUnavailableError', () => {
      const error = new ServiceUnavailableError('Database unavailable');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(503);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('SERVICE_UNAVAILABLE');
    });
  });

  describe('Unexpected Errors', () => {
    it('should handle generic Error with 500 status code', () => {
      const error = new Error('Unexpected error');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('INTERNAL_ERROR');
    });

    it('should use error message for unexpected errors in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const error = new Error('Database connection failed');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(jsonMock.mock.calls[0][0].error.message).toBe('Database connection failed');

      process.env.NODE_ENV = originalEnv;
    });

    it('should hide error details for unexpected errors in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const error = new Error('Internal database error with sensitive info');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(jsonMock.mock.calls[0][0].error.message).toBe('An unexpected error occurred');

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Error Logging', () => {
    it('should log server errors (5xx) with console.error', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const error = new InternalError('Database error');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(consoleErrorSpy).toHaveBeenCalled();
      const logCall = consoleErrorSpy.mock.calls[0];
      expect(logCall[0]).toContain('Server Error');
    });

    it('should log client errors (4xx) with console.warn', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      const error = new ValidationError('Invalid input');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(consoleWarnSpy).toHaveBeenCalled();
      const logCall = consoleWarnSpy.mock.calls[0];
      expect(logCall[0]).toContain('Client Error');
    });

    it('should include request context in logs', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      mockRequest = {
        ...mockRequest,
        method: 'POST',
        path: '/api/notifications'
      };
      const error = new ValidationError('Invalid data');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      const logContext = consoleWarnSpy.mock.calls[0][1];
      expect(logContext.method).toBe('POST');
      expect(logContext.path).toBe('/api/notifications');
      expect(logContext.statusCode).toBe(400);
    });

    it('should include stack trace for server errors', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const error = new InternalError('Critical error');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      const logData = consoleErrorSpy.mock.calls[0][1];
      expect(logData.error.stack).toBeDefined();
    });

    it('should not include stack trace for client errors', () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      const error = new ValidationError('Invalid input');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      const logData = consoleWarnSpy.mock.calls[0][1];
      expect(logData.error.stack).toBeUndefined();
    });
  });

  describe('Error Details', () => {
    it('should include error details when provided', () => {
      const details = { field: 'email', reason: 'Invalid format' };
      const error = new ValidationError('Validation failed', details);

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      const response = jsonMock.mock.calls[0][0];
      expect(response.error.details).toEqual(details);
    });

    it('should handle NotFoundError with resource and identifier', () => {
      const error = new NotFoundError('User', 'user-123');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      const response = jsonMock.mock.calls[0][0];
      expect(response.error.message).toContain('User');
      expect(response.error.message).toContain('user-123');
      expect(response.error.details).toEqual({
        resource: 'User',
        identifier: 'user-123'
      });
    });

    it('should handle errors without details', () => {
      const error = new AuthenticationError('Invalid token');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      const response = jsonMock.mock.calls[0][0];
      expect(response.error.details).toBeUndefined();
    });
  });

  describe('Custom Error Classes', () => {
    it('should correctly identify AppError instances', () => {
      const error = new AppError('Custom error', 418, 'CUSTOM_ERROR');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusMock).toHaveBeenCalledWith(418);
      expect(jsonMock.mock.calls[0][0].error.code).toBe('CUSTOM_ERROR');
    });

    it('should mark AppError as operational', () => {
      const error = new ValidationError('Test');
      expect(error.isOperational).toBe(true);
    });

    it('should preserve error stack trace', () => {
      const error = new ValidationError('Test error');
      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('Test error');
    });
  });
});
