import { Request, Response, NextFunction } from 'express';
import { AppError } from './errors';

/**
 * Error response format interface
 */
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    path: string;
  };
}

/**
 * Centralized error handling middleware
 * 
 * Features:
 * - Maps different error types to appropriate HTTP status codes
 * - Provides consistent error response format
 * - Logs errors with context for debugging
 * - Handles both operational and unexpected errors
 * 
 * @param err - The error object
 * @param req - Express request object
 * @param res - Express response object
 * @param _next - Express next function (unused but required for error middleware signature)
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Default values for unexpected errors
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Internal server error';
  let details: any = undefined;

  // Check if it's an operational error (AppError)
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else {
    // Handle unexpected errors
    // In production, don't expose internal error details
    if (process.env.NODE_ENV === 'production') {
      message = 'An unexpected error occurred';
    } else {
      message = err.message || 'Internal server error';
    }
  }

  // Build error response
  const response: ErrorResponse = {
    error: {
      code,
      message,
      details,
      timestamp: new Date().toISOString(),
      path: req.path
    }
  };

  // Log error with context for debugging
  logError(err, req, statusCode);

  // Send error response
  res.status(statusCode).json(response);
};

/**
 * Logs error details with request context
 * 
 * @param err - The error object
 * @param req - Express request object
 * @param statusCode - HTTP status code
 */
function logError(err: Error | AppError, req: Request, statusCode: number): void {
  const isOperational = err instanceof AppError && err.isOperational;
  
  // Build log context
  const logContext = {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    statusCode,
    isOperational,
    userId: (req as any).user?.userId, // If user is attached by auth middleware
    ip: req.ip,
    userAgent: req.get('user-agent')
  };

  // Log based on error severity
  if (statusCode >= 500) {
    // Server errors - log with full stack trace
    console.error('❌ Server Error:', {
      ...logContext,
      error: {
        name: err.name,
        message: err.message,
        code: err instanceof AppError ? err.code : undefined,
        details: err instanceof AppError ? err.details : undefined,
        stack: err.stack
      }
    });
  } else if (statusCode >= 400) {
    // Client errors - log without stack trace
    console.warn('⚠️  Client Error:', {
      ...logContext,
      error: {
        name: err.name,
        message: err.message,
        code: err instanceof AppError ? err.code : undefined,
        details: err instanceof AppError ? err.details : undefined
      }
    });
  } else {
    // Unexpected status code
    console.log('ℹ️  Error:', {
      ...logContext,
      error: {
        name: err.name,
        message: err.message
      }
    });
  }
}
