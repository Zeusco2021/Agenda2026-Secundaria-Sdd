import { Request, Response, NextFunction } from 'express';
import {
  isValidEmail,
  isValidUUID,
  isValidDateString,
  isValidISODateTime,
  isValidYear,
  isValidMonth,
  containsSQLInjection,
  containsXSS,
  sanitizeString,
  validateRequiredFields,
  validateUUIDParam,
  validateEmail,
  validateDateField,
  validateArrayField,
  validateStringLength,
  validateNumberRange,
  validateAndSanitizeContent,
  validateDateRangeQuery,
  validateYearMonthParams
} from '../../src/middleware/validation.middleware';
import { ValidationError } from '../../src/middleware/errors';

describe('Validation Middleware', () => {
  describe('Format Validators', () => {
    describe('isValidEmail', () => {
      it('should validate correct email formats', () => {
        expect(isValidEmail('test@example.com')).toBe(true);
        expect(isValidEmail('user.name+tag@example.co.uk')).toBe(true);
        expect(isValidEmail('test_123@test-domain.com')).toBe(true);
      });

      it('should reject invalid email formats', () => {
        expect(isValidEmail('invalid')).toBe(false);
        expect(isValidEmail('test@')).toBe(false);
        expect(isValidEmail('@example.com')).toBe(false);
        expect(isValidEmail('test @example.com')).toBe(false);
        expect(isValidEmail('')).toBe(false);
      });

      it('should reject emails longer than 255 characters', () => {
        const longEmail = 'a'.repeat(250) + '@test.com';
        expect(isValidEmail(longEmail)).toBe(false);
      });
    });

    describe('isValidUUID', () => {
      it('should validate correct UUID v4 formats', () => {
        expect(isValidUUID('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
        expect(isValidUUID('6ba7b810-9dad-41d1-80b4-00c04fd430c8')).toBe(true);
      });

      it('should reject invalid UUID formats', () => {
        expect(isValidUUID('invalid-uuid')).toBe(false);
        expect(isValidUUID('550e8400-e29b-11d4-a716-446655440000')).toBe(false); // Not v4
        expect(isValidUUID('550e8400e29b41d4a716446655440000')).toBe(false); // No dashes
        expect(isValidUUID('')).toBe(false);
      });
    });

    describe('isValidDateString', () => {
      it('should validate correct date formats (YYYY-MM-DD)', () => {
        expect(isValidDateString('2024-01-15')).toBe(true);
        expect(isValidDateString('2024-12-31')).toBe(true);
        expect(isValidDateString('2024-02-29')).toBe(true); // Leap year
      });

      it('should reject invalid date formats', () => {
        expect(isValidDateString('2024-13-01')).toBe(false); // Invalid month
        expect(isValidDateString('2024-02-30')).toBe(false); // Invalid day
        expect(isValidDateString('2023-02-29')).toBe(false); // Not a leap year
        expect(isValidDateString('24-01-15')).toBe(false); // Wrong format
        expect(isValidDateString('2024/01/15')).toBe(false); // Wrong separator
        expect(isValidDateString('')).toBe(false);
      });
    });

    describe('isValidISODateTime', () => {
      it('should validate ISO 8601 datetime strings', () => {
        expect(isValidISODateTime('2024-01-15T10:30:00Z')).toBe(true);
        expect(isValidISODateTime('2024-01-15T10:30:00.000Z')).toBe(true);
        expect(isValidISODateTime('2024-01-15')).toBe(true);
      });

      it('should reject invalid datetime strings', () => {
        expect(isValidISODateTime('invalid')).toBe(false);
        expect(isValidISODateTime('')).toBe(false);
      });
    });

    describe('isValidYear', () => {
      it('should validate years between 2000 and 2100', () => {
        expect(isValidYear(2024)).toBe(true);
        expect(isValidYear(2000)).toBe(true);
        expect(isValidYear(2100)).toBe(true);
      });

      it('should reject years outside valid range', () => {
        expect(isValidYear(1999)).toBe(false);
        expect(isValidYear(2101)).toBe(false);
        expect(isValidYear(2024.5)).toBe(false); // Not an integer
      });
    });

    describe('isValidMonth', () => {
      it('should validate months between 1 and 12', () => {
        expect(isValidMonth(1)).toBe(true);
        expect(isValidMonth(6)).toBe(true);
        expect(isValidMonth(12)).toBe(true);
      });

      it('should reject invalid months', () => {
        expect(isValidMonth(0)).toBe(false);
        expect(isValidMonth(13)).toBe(false);
        expect(isValidMonth(6.5)).toBe(false); // Not an integer
      });
    });
  });

  describe('Security Validators', () => {
    describe('containsSQLInjection', () => {
      it('should detect SQL injection patterns', () => {
        expect(containsSQLInjection("'; DROP TABLE users; --")).toBe(true);
        expect(containsSQLInjection("1' OR '1'='1")).toBe(true);
        expect(containsSQLInjection("SELECT * FROM users")).toBe(true);
        expect(containsSQLInjection("UNION SELECT password")).toBe(true);
        expect(containsSQLInjection("admin'--")).toBe(true);
      });

      it('should not flag normal text', () => {
        expect(containsSQLInjection('This is a normal message')).toBe(false);
        expect(containsSQLInjection('Hello, how are you?')).toBe(false);
      });
    });

    describe('containsXSS', () => {
      it('should detect XSS patterns', () => {
        expect(containsXSS('<script>alert("XSS")</script>')).toBe(true);
        expect(containsXSS('<iframe src="evil.com"></iframe>')).toBe(true);
        expect(containsXSS('javascript:alert(1)')).toBe(true);
        expect(containsXSS('<img onerror="alert(1)">')).toBe(true);
        expect(containsXSS('<div onclick="malicious()">')).toBe(true);
      });

      it('should not flag normal HTML-like text', () => {
        expect(containsXSS('This is a normal message')).toBe(false);
        expect(containsXSS('Price < 100 and > 50')).toBe(false);
      });
    });

    describe('sanitizeString', () => {
      it('should remove null bytes and trim whitespace', () => {
        expect(sanitizeString('  hello  ')).toBe('hello');
        expect(sanitizeString('test\0string')).toBe('teststring');
        expect(sanitizeString('  test\0  ')).toBe('test');
      });

      it('should handle empty strings', () => {
        expect(sanitizeString('')).toBe('');
        expect(sanitizeString('   ')).toBe('');
      });
    });
  });

  describe('Validation Middleware Functions', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let mockNext: NextFunction;

    beforeEach(() => {
      mockReq = {
        body: {},
        params: {},
        query: {},
        path: '/test'
      };
      mockRes = {};
      mockNext = jest.fn();
    });

    describe('validateRequiredFields', () => {
      it('should pass when all required fields are present', () => {
        mockReq.body = { field1: 'value1', field2: 'value2' };
        const middleware = validateRequiredFields(['field1', 'field2']);
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError when fields are missing', () => {
        mockReq.body = { field1: 'value1' };
        const middleware = validateRequiredFields(['field1', 'field2']);
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError when fields are empty strings', () => {
        mockReq.body = { field1: 'value1', field2: '' };
        const middleware = validateRequiredFields(['field1', 'field2']);
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });

    describe('validateUUIDParam', () => {
      it('should pass when UUID is valid', () => {
        mockReq.params = { id: '550e8400-e29b-41d4-a716-446655440000' };
        const middleware = validateUUIDParam('id');
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError when UUID is invalid', () => {
        mockReq.params = { id: 'invalid-uuid' };
        const middleware = validateUUIDParam('id');
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });

    describe('validateEmail', () => {
      it('should pass when email is valid', () => {
        mockReq.body = { email: 'test@example.com' };
        const middleware = validateEmail();
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError when email is invalid', () => {
        mockReq.body = { email: 'invalid-email' };
        const middleware = validateEmail();
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });

    describe('validateArrayField', () => {
      it('should pass when array meets requirements', () => {
        mockReq.body = { items: ['item1', 'item2'] };
        const middleware = validateArrayField('items', { minLength: 1, maxLength: 5 });
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError when not an array', () => {
        mockReq.body = { items: 'not-an-array' };
        const middleware = validateArrayField('items');
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError when array is too short', () => {
        mockReq.body = { items: [] };
        const middleware = validateArrayField('items', { minLength: 1 });
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError when array is too long', () => {
        mockReq.body = { items: [1, 2, 3, 4, 5, 6] };
        const middleware = validateArrayField('items', { maxLength: 5 });
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });

    describe('validateStringLength', () => {
      it('should pass when string length is valid', () => {
        mockReq.body = { text: 'hello' };
        const middleware = validateStringLength('text', { minLength: 3, maxLength: 10 });
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError when string is too short', () => {
        mockReq.body = { text: 'hi' };
        const middleware = validateStringLength('text', { minLength: 3 });
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError when string is too long', () => {
        mockReq.body = { text: 'this is a very long string' };
        const middleware = validateStringLength('text', { maxLength: 10 });
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });

    describe('validateNumberRange', () => {
      it('should pass when number is in valid range', () => {
        mockReq.body = { age: 25 };
        const middleware = validateNumberRange('age', { min: 18, max: 100, integer: true });
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError when number is too small', () => {
        mockReq.body = { age: 10 };
        const middleware = validateNumberRange('age', { min: 18 });
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError when number is too large', () => {
        mockReq.body = { age: 150 };
        const middleware = validateNumberRange('age', { max: 100 });
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError when not an integer', () => {
        mockReq.body = { age: 25.5 };
        const middleware = validateNumberRange('age', { integer: true });
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });

    describe('validateAndSanitizeContent', () => {
      it('should pass and sanitize valid content', () => {
        mockReq.body = { content: '  This is a valid message  ' };
        const middleware = validateAndSanitizeContent('content');
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockReq.body.content).toBe('This is a valid message');
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError for SQL injection', () => {
        mockReq.body = { content: "'; DROP TABLE users; --" };
        const middleware = validateAndSanitizeContent('content');
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError for XSS', () => {
        mockReq.body = { content: '<script>alert("XSS")</script>' };
        const middleware = validateAndSanitizeContent('content');
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });

    describe('validateDateRangeQuery', () => {
      it('should pass when date range is valid', () => {
        mockReq.query = {
          startDate: '2024-01-01T00:00:00Z',
          endDate: '2024-12-31T23:59:59Z'
        };
        const middleware = validateDateRangeQuery();
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError when startDate is after endDate', () => {
        mockReq.query = {
          startDate: '2024-12-31T00:00:00Z',
          endDate: '2024-01-01T00:00:00Z'
        };
        const middleware = validateDateRangeQuery();
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError for invalid date format', () => {
        mockReq.query = {
          startDate: 'invalid-date'
        };
        const middleware = validateDateRangeQuery();
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });

    describe('validateYearMonthParams', () => {
      it('should pass when year and month are valid', () => {
        mockReq.params = { year: '2024', month: '6' };
        const middleware = validateYearMonthParams();
        
        middleware(mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockNext).toHaveBeenCalled();
      });

      it('should throw ValidationError for invalid year', () => {
        mockReq.params = { year: '1999', month: '6' };
        const middleware = validateYearMonthParams();
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });

      it('should throw ValidationError for invalid month', () => {
        mockReq.params = { year: '2024', month: '13' };
        const middleware = validateYearMonthParams();
        
        expect(() => {
          middleware(mockReq as Request, mockRes as Response, mockNext);
        }).toThrow(ValidationError);
      });
    });
  });
});
