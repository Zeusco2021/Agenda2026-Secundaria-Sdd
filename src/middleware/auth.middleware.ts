import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../modules/auth/auth.service';
import { Role } from '../models/User';

// Extend Express Request to include user information
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        username: string;
        role: Role;
        fullName: string;
      };
    }
  }
}

const authService = new AuthService();

/**
 * Middleware to authenticate requests using JWT tokens
 * Expects Authorization header with format: "Bearer <token>"
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      res.status(401).json({
        error: {
          code: 'NO_TOKEN',
          message: 'No authorization token provided',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    // Extract token from "Bearer <token>" format
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      res.status(401).json({
        error: {
          code: 'INVALID_TOKEN_FORMAT',
          message: 'Authorization header must be in format: Bearer <token>',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    const token = parts[1];

    // Validate token
    const userInfo = await authService.validateToken(token);
    
    // Attach user info to request
    req.user = userInfo;
    
    next();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Authentication failed';
    res.status(401).json({
      error: {
        code: 'AUTHENTICATION_FAILED',
        message,
        timestamp: new Date().toISOString(),
        path: req.path
      }
    });
  }
};

/**
 * Middleware to authorize requests based on user roles
 * Must be used after authenticate middleware
 * @param roles - Array of allowed roles
 */
export const authorize = (roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'NOT_AUTHENTICATED',
          message: 'User must be authenticated',
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: `Access denied. Required roles: ${roles.join(', ')}`,
          details: {
            userRole: req.user.role,
            requiredRoles: roles
          },
          timestamp: new Date().toISOString(),
          path: req.path
        }
      });
      return;
    }

    next();
  };
};
