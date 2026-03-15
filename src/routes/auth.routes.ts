import { Router, Request, Response } from 'express';
import { AuthService } from '../modules/auth/auth.service';
import { authenticate } from '../middleware/auth.middleware';
import { 
  validateRequiredFields,
  validateStringLength,
  containsSQLInjection,
  containsXSS,
  sanitizeString
} from '../middleware/validation.middleware';
import { ValidationError } from '../middleware/errors';

const router = Router();
const authService = new AuthService();

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
router.post('/login', 
  validateRequiredFields(['username', 'password']),
  validateStringLength('username', { minLength: 3, maxLength: 100 }),
  validateStringLength('password', { minLength: 1, maxLength: 255 }),
  async (req: Request, res: Response): Promise<void> => {
    try {
      let { username, password } = req.body;

      // Sanitize inputs
      username = sanitizeString(username);
      password = sanitizeString(password);

      // Check for SQL injection and XSS
      if (containsSQLInjection(username) || containsXSS(username)) {
        throw new ValidationError('Username contains invalid characters');
      }

      // Authenticate user
      const authToken = await authService.login({ username, password });

      res.json({
        token: authToken.token,
        expiresAt: authToken.expiresAt,
        userId: authToken.userId,
        role: authToken.role
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed';
      
      // Return 401 for invalid credentials
      if (message === 'Invalid credentials') {
        res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password',
            timestamp: new Date().toISOString(),
            path: req.path
          }
        });
        return;
      }

      throw error;
    }
  }
);

/**
 * POST /api/auth/logout
 * Revoke current JWT token
 * Requires authentication
 */
router.post('/logout', authenticate, async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];

    if (!token) {
      throw new ValidationError('No token provided');
    }

    await authService.logout(token);

    res.json({
      message: 'Logged out successfully'
    });
  } catch (error) {
    throw error;
  }
});

/**
 * GET /api/auth/validate
 * Validate current JWT token and return user information
 * Requires authentication
 */
router.get('/validate', authenticate, (req: Request, res: Response) => {
  // If we reach here, the token is valid (authenticate middleware passed)
  res.json({
    valid: true,
    user: req.user
  });
});

export default router;
