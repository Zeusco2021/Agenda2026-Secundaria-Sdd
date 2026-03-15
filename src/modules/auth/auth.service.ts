import { AppDataSource } from '../../config/database';
import { Teacher } from '../../models/Teacher';
import { Parent } from '../../models/Parent';
import { Role } from '../../models/User';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

export interface Credentials {
  username: string;
  password: string;
}

export interface AuthToken {
  token: string;
  expiresAt: Date;
  userId: string;
  role: Role;
}

export interface UserInfo {
  userId: string;
  username: string;
  role: Role;
  fullName: string;
}

interface JwtPayload {
  userId: string;
  username: string;
  role: Role;
  fullName: string;
}

// In-memory token blacklist (in production, use Redis or database)
const tokenBlacklist = new Set<string>();

export class AuthService {
  private readonly JWT_SECRET: string;
  private readonly JWT_EXPIRES_IN: string;
  private readonly SALT_ROUNDS = 10;

  constructor() {
    this.JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    this.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
  }

  /**
   * Authenticate a user and return a token
   * @param credentials - User credentials (username and password)
   * @returns AuthToken with JWT token and user information
   * @throws Error if credentials are invalid
   */
  async login(credentials: Credentials): Promise<AuthToken> {
    const { username, password } = credentials;

    // Try to find user as teacher first
    const teacherRepo = AppDataSource.getRepository(Teacher);
    const teacher = await teacherRepo.findOne({ where: { username } });

    if (teacher) {
      const isValid = await bcrypt.compare(password, teacher.passwordHash);
      if (!isValid) {
        throw new Error('Invalid credentials');
      }

      return this.generateToken({
        userId: teacher.id,
        username: teacher.username,
        role: Role.TEACHER,
        fullName: teacher.fullName
      });
    }

    // Try to find user as parent
    const parentRepo = AppDataSource.getRepository(Parent);
    const parent = await parentRepo.findOne({ where: { username } });

    if (parent) {
      const isValid = await bcrypt.compare(password, parent.passwordHash);
      if (!isValid) {
        throw new Error('Invalid credentials');
      }

      return this.generateToken({
        userId: parent.id,
        username: parent.username,
        role: Role.PARENT,
        fullName: parent.fullName
      });
    }

    // User not found
    throw new Error('Invalid credentials');
  }

  /**
   * Validate a JWT token and return user information
   * @param token - JWT token string
   * @returns UserInfo with user details
   * @throws Error if token is invalid, expired, or revoked
   */
  async validateToken(token: string): Promise<UserInfo> {
    // Check if token is blacklisted
    if (tokenBlacklist.has(token)) {
      throw new Error('Token has been revoked');
    }

    try {
      const decoded = jwt.verify(token, this.JWT_SECRET) as JwtPayload;
      
      return {
        userId: decoded.userId,
        username: decoded.username,
        role: decoded.role,
        fullName: decoded.fullName
      };
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('Token has expired');
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Invalid token');
      }
      throw error;
    }
  }

  /**
   * Revoke a token (logout)
   * @param token - JWT token to revoke
   */
  async logout(token: string): Promise<void> {
    // Add token to blacklist
    tokenBlacklist.add(token);
  }

  /**
   * Check if a user has a specific role
   * @param userId - User ID
   * @param role - Role to check
   * @returns true if user has the role, false otherwise
   */
  async hasRole(userId: string, role: Role): Promise<boolean> {
    if (role === Role.TEACHER) {
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const teacher = await teacherRepo.findOne({ where: { id: userId } });
      return teacher !== null;
    }

    if (role === Role.PARENT) {
      const parentRepo = AppDataSource.getRepository(Parent);
      const parent = await parentRepo.findOne({ where: { id: userId } });
      return parent !== null;
    }

    return false;
  }

  /**
   * Hash a password using bcrypt
   * @param password - Plain text password
   * @returns Hashed password
   */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * Generate a JWT token for a user
   * @param payload - User information to encode in token
   * @returns AuthToken with JWT and expiration
   */
  private generateToken(payload: JwtPayload): AuthToken {
    const token = jwt.sign(
      payload as object,
      this.JWT_SECRET,
      { expiresIn: this.JWT_EXPIRES_IN } as jwt.SignOptions
    );

    // Calculate expiration date
    const decoded = jwt.decode(token) as any;
    const expiresAt = new Date(decoded.exp * 1000);

    return {
      token,
      expiresAt,
      userId: payload.userId,
      role: payload.role
    };
  }
}
