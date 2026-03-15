import { Request, Response, NextFunction } from 'express';
import { ValidationError } from './errors';

/**
 * Validation middleware for input data
 * Provides comprehensive validation for:
 * - Data formats (emails, dates, UUIDs)
 * - Required fields
 * - Value ranges
 * - SQL injection and XSS prevention
 */

// ============================================================================
// FORMAT VALIDATORS
// ============================================================================

/**
 * Validates email format
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  
  // RFC 5322 compliant email regex (simplified)
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email) && email.length <= 255;
}

/**
 * Validates UUID format (v4)
 */
export function isValidUUID(uuid: string): boolean {
  if (!uuid || typeof uuid !== 'string') return false;
  
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Validates date string format (YYYY-MM-DD)
 */
export function isValidDateString(dateStr: string): boolean {
  if (!dateStr || typeof dateStr !== 'string') return false;
  
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateStr)) return false;
  
  // Parse and validate actual date
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);
  
  const date = new Date(year, month - 1, day);
  
  return !isNaN(date.getTime()) &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
}

/**
 * Validates ISO 8601 datetime string
 */
export function isValidISODateTime(dateStr: string): boolean {
  if (!dateStr || typeof dateStr !== 'string') return false;
  
  const date = new Date(dateStr);
  return !isNaN(date.getTime());
}

/**
 * Validates year is within reasonable range
 */
export function isValidYear(year: number): boolean {
  return Number.isInteger(year) && year >= 2000 && year <= 2100;
}

/**
 * Validates month is between 1-12
 */
export function isValidMonth(month: number): boolean {
  return Number.isInteger(month) && month >= 1 && month <= 12;
}

// ============================================================================
// SECURITY VALIDATORS
// ============================================================================

/**
 * Detects potential SQL injection patterns
 * Note: This is a defense-in-depth measure. Primary protection is parameterized queries.
 */
export function containsSQLInjection(input: string): boolean {
  if (!input || typeof input !== 'string') return false;
  
  // Common SQL injection patterns
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION|DECLARE)\b)/i,
    /(--|;|\/\*|\*\/|xp_|sp_)/i,
    /('(\s)*(OR|AND)(\s)*'?\d)/i,
    /('(\s)*(OR|AND)(\s)*'?')/i
  ];
  
  return sqlPatterns.some(pattern => pattern.test(input));
}

/**
 * Detects potential XSS patterns
 */
export function containsXSS(input: string): boolean {
  if (!input || typeof input !== 'string') return false;
  
  // Common XSS patterns
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi, // Event handlers like onclick=, onload=
    /<embed\b/gi,
    /<object\b/gi
  ];
  
  return xssPatterns.some(pattern => pattern.test(input));
}

/**
 * Sanitizes string input by removing potentially dangerous characters
 */
export function sanitizeString(input: string): string {
  if (!input || typeof input !== 'string') return input;
  
  // Remove null bytes
  let sanitized = input.replace(/\0/g, '');
  
  // Trim whitespace
  sanitized = sanitized.trim();
  
  return sanitized;
}

// ============================================================================
// VALIDATION MIDDLEWARE FACTORIES
// ============================================================================

/**
 * Middleware to validate required fields in request body
 */
export function validateRequiredFields(fields: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const missingFields: string[] = [];
    
    for (const field of fields) {
      if (req.body[field] === undefined || req.body[field] === null || req.body[field] === '') {
        missingFields.push(field);
      }
    }
    
    if (missingFields.length > 0) {
      throw new ValidationError(
        `Missing required fields: ${missingFields.join(', ')}`,
        { missingFields }
      );
    }
    
    next();
  };
}

/**
 * Middleware to validate UUID format in route parameters
 */
export function validateUUIDParam(paramName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const value = req.params[paramName];
    
    if (!value) {
      throw new ValidationError(`Parameter '${paramName}' is required`);
    }
    
    if (!isValidUUID(value)) {
      throw new ValidationError(
        `Invalid UUID format for parameter '${paramName}'`,
        { paramName, value }
      );
    }
    
    next();
  };
}

/**
 * Middleware to validate email format in request body
 */
export function validateEmail(fieldName: string = 'email') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const email = req.body[fieldName];
    
    if (!email) {
      throw new ValidationError(`Field '${fieldName}' is required`);
    }
    
    if (!isValidEmail(email)) {
      throw new ValidationError(
        `Invalid email format for field '${fieldName}'`,
        { fieldName, value: email }
      );
    }
    
    next();
  };
}

/**
 * Middleware to validate date format in request body
 */
export function validateDateField(fieldName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const dateStr = req.body[fieldName];
    
    if (!dateStr) {
      throw new ValidationError(`Field '${fieldName}' is required`);
    }
    
    if (!isValidDateString(dateStr)) {
      throw new ValidationError(
        `Invalid date format for field '${fieldName}'. Expected YYYY-MM-DD`,
        { fieldName, value: dateStr }
      );
    }
    
    next();
  };
}

/**
 * Middleware to validate array field
 */
export function validateArrayField(fieldName: string, options?: { minLength?: number; maxLength?: number }) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const value = req.body[fieldName];
    
    if (!Array.isArray(value)) {
      throw new ValidationError(
        `Field '${fieldName}' must be an array`,
        { fieldName, receivedType: typeof value }
      );
    }
    
    if (options?.minLength !== undefined && value.length < options.minLength) {
      throw new ValidationError(
        `Field '${fieldName}' must contain at least ${options.minLength} items`,
        { fieldName, length: value.length, minLength: options.minLength }
      );
    }
    
    if (options?.maxLength !== undefined && value.length > options.maxLength) {
      throw new ValidationError(
        `Field '${fieldName}' must contain at most ${options.maxLength} items`,
        { fieldName, length: value.length, maxLength: options.maxLength }
      );
    }
    
    next();
  };
}

/**
 * Middleware to validate string length
 */
export function validateStringLength(
  fieldName: string,
  options: { minLength?: number; maxLength?: number }
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const value = req.body[fieldName];
    
    if (typeof value !== 'string') {
      throw new ValidationError(
        `Field '${fieldName}' must be a string`,
        { fieldName, receivedType: typeof value }
      );
    }
    
    if (options.minLength !== undefined && value.length < options.minLength) {
      throw new ValidationError(
        `Field '${fieldName}' must be at least ${options.minLength} characters`,
        { fieldName, length: value.length, minLength: options.minLength }
      );
    }
    
    if (options.maxLength !== undefined && value.length > options.maxLength) {
      throw new ValidationError(
        `Field '${fieldName}' must be at most ${options.maxLength} characters`,
        { fieldName, length: value.length, maxLength: options.maxLength }
      );
    }
    
    next();
  };
}

/**
 * Middleware to validate numeric range
 */
export function validateNumberRange(
  fieldName: string,
  options: { min?: number; max?: number; integer?: boolean }
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const value = req.body[fieldName];
    
    if (typeof value !== 'number' || isNaN(value)) {
      throw new ValidationError(
        `Field '${fieldName}' must be a valid number`,
        { fieldName, receivedValue: value }
      );
    }
    
    if (options.integer && !Number.isInteger(value)) {
      throw new ValidationError(
        `Field '${fieldName}' must be an integer`,
        { fieldName, value }
      );
    }
    
    if (options.min !== undefined && value < options.min) {
      throw new ValidationError(
        `Field '${fieldName}' must be at least ${options.min}`,
        { fieldName, value, min: options.min }
      );
    }
    
    if (options.max !== undefined && value > options.max) {
      throw new ValidationError(
        `Field '${fieldName}' must be at most ${options.max}`,
        { fieldName, value, max: options.max }
      );
    }
    
    next();
  };
}

/**
 * Middleware to sanitize and validate text content against XSS and SQL injection
 */
export function validateAndSanitizeContent(fieldName: string = 'content') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const content = req.body[fieldName];
    
    if (!content || typeof content !== 'string') {
      throw new ValidationError(
        `Field '${fieldName}' must be a non-empty string`,
        { fieldName }
      );
    }
    
    // Check for SQL injection patterns
    if (containsSQLInjection(content)) {
      throw new ValidationError(
        `Field '${fieldName}' contains potentially dangerous SQL patterns`,
        { fieldName }
      );
    }
    
    // Check for XSS patterns
    if (containsXSS(content)) {
      throw new ValidationError(
        `Field '${fieldName}' contains potentially dangerous script content`,
        { fieldName }
      );
    }
    
    // Sanitize the content
    req.body[fieldName] = sanitizeString(content);
    
    next();
  };
}

/**
 * Middleware to validate query parameter date range
 */
export function validateDateRangeQuery() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { startDate, endDate } = req.query;
    
    if (startDate && typeof startDate === 'string') {
      if (!isValidISODateTime(startDate)) {
        throw new ValidationError(
          'Invalid startDate format. Expected ISO 8601 datetime',
          { startDate }
        );
      }
    }
    
    if (endDate && typeof endDate === 'string') {
      if (!isValidISODateTime(endDate)) {
        throw new ValidationError(
          'Invalid endDate format. Expected ISO 8601 datetime',
          { endDate }
        );
      }
    }
    
    // Validate that startDate is before endDate
    if (startDate && endDate) {
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      
      if (start > end) {
        throw new ValidationError(
          'startDate must be before or equal to endDate',
          { startDate, endDate }
        );
      }
    }
    
    next();
  };
}

/**
 * Middleware to validate year and month parameters
 */
export function validateYearMonthParams() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const year = parseInt(req.params.year, 10);
    const month = parseInt(req.params.month, 10);
    
    if (isNaN(year) || isNaN(month)) {
      throw new ValidationError(
        'Year and month must be valid numbers',
        { year: req.params.year, month: req.params.month }
      );
    }
    
    if (!isValidYear(year)) {
      throw new ValidationError(
        'Year must be between 2000 and 2100',
        { year }
      );
    }
    
    if (!isValidMonth(month)) {
      throw new ValidationError(
        'Month must be between 1 and 12',
        { month }
      );
    }
    
    next();
  };
}

/**
 * Composite validation middleware for notification creation
 */
export function validateNotificationCreation() {
  return [
    validateRequiredFields(['subjectId', 'studentId', 'courseId', 'content', 'parentIds']),
    validateArrayField('parentIds', { minLength: 1, maxLength: 10 }),
    validateStringLength('content', { minLength: 10, maxLength: 5000 }),
    validateAndSanitizeContent('content'),
    // Validate all IDs are UUIDs
    (req: Request, res: Response, next: NextFunction): void => {
      const { subjectId, studentId, courseId, parentIds } = req.body;
      
      if (!isValidUUID(subjectId)) {
        throw new ValidationError('Invalid UUID format for subjectId', { subjectId });
      }
      
      if (!isValidUUID(studentId)) {
        throw new ValidationError('Invalid UUID format for studentId', { studentId });
      }
      
      if (!isValidUUID(courseId)) {
        throw new ValidationError('Invalid UUID format for courseId', { courseId });
      }
      
      // Validate each parent ID
      for (let i = 0; i < parentIds.length; i++) {
        if (!isValidUUID(parentIds[i])) {
          throw new ValidationError(
            `Invalid UUID format for parentIds[${i}]`,
            { index: i, value: parentIds[i] }
          );
        }
      }
      
      next();
    }
  ];
}
