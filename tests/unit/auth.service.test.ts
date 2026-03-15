import { AuthService } from '../../src/modules/auth/auth.service';
import { AppDataSource } from '../../src/config/database';
import { Teacher } from '../../src/models/Teacher';
import { Parent } from '../../src/models/Parent';
import { Role } from '../../src/models/User';
import { randomUUID } from 'crypto';

describe('AuthService', () => {
  let authService: AuthService;

  beforeAll(async () => {
    // Initialize database connection
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    authService = new AuthService();
  });

  afterAll(async () => {
    // Close database connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });

  beforeEach(async () => {
    // Clean up database before each test
    const teacherRepo = AppDataSource.getRepository(Teacher);
    const parentRepo = AppDataSource.getRepository(Parent);
    await teacherRepo.clear();
    await parentRepo.clear();
  });

  describe('login', () => {
    it('should authenticate a teacher with valid credentials', async () => {
      // Create a test teacher
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await authService.hashPassword('password123');
      const teacher = teacherRepo.create({
        id: randomUUID(),
        username: 'teacher1',
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        passwordHash
      });
      await teacherRepo.save(teacher);

      // Login
      const result = await authService.login({
        username: 'teacher1',
        password: 'password123'
      });

      expect(result.token).toBeDefined();
      expect(result.userId).toBe(teacher.id);
      expect(result.role).toBe(Role.TEACHER);
      expect(result.expiresAt).toBeInstanceOf(Date);
    });

    it('should authenticate a parent with valid credentials', async () => {
      // Create a test parent
      const parentRepo = AppDataSource.getRepository(Parent);
      const passwordHash = await authService.hashPassword('password123');
      const parent = parentRepo.create({
        id: randomUUID(),
        username: 'parent1',
        fullName: 'Jane Parent',
        email: 'parent@test.com',
        passwordHash
      });
      await parentRepo.save(parent);

      // Login
      const result = await authService.login({
        username: 'parent1',
        password: 'password123'
      });

      expect(result.token).toBeDefined();
      expect(result.userId).toBe(parent.id);
      expect(result.role).toBe(Role.PARENT);
      expect(result.expiresAt).toBeInstanceOf(Date);
    });

    it('should reject invalid password', async () => {
      // Create a test teacher
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await authService.hashPassword('password123');
      const teacher = teacherRepo.create({
        id: randomUUID(),
        username: 'teacher1',
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        passwordHash
      });
      await teacherRepo.save(teacher);

      // Try to login with wrong password
      await expect(
        authService.login({
          username: 'teacher1',
          password: 'wrongpassword'
        })
      ).rejects.toThrow('Invalid credentials');
    });

    it('should reject non-existent user', async () => {
      await expect(
        authService.login({
          username: 'nonexistent',
          password: 'password123'
        })
      ).rejects.toThrow('Invalid credentials');
    });
  });

  describe('validateToken', () => {
    it('should validate a valid token', async () => {
      // Create a test teacher and login
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await authService.hashPassword('password123');
      const teacher = teacherRepo.create({
        id: randomUUID(),
        username: 'teacher1',
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const authToken = await authService.login({
        username: 'teacher1',
        password: 'password123'
      });

      // Validate token
      const userInfo = await authService.validateToken(authToken.token);

      expect(userInfo.userId).toBe(teacher.id);
      expect(userInfo.username).toBe('teacher1');
      expect(userInfo.role).toBe(Role.TEACHER);
      expect(userInfo.fullName).toBe('John Teacher');
    });

    it('should reject invalid token', async () => {
      await expect(
        authService.validateToken('invalid-token')
      ).rejects.toThrow('Invalid token');
    });

    it('should reject revoked token', async () => {
      // Create a test teacher and login
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await authService.hashPassword('password123');
      const teacher = teacherRepo.create({
        id: randomUUID(),
        username: 'teacher1',
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const authToken = await authService.login({
        username: 'teacher1',
        password: 'password123'
      });

      // Logout (revoke token)
      await authService.logout(authToken.token);

      // Try to validate revoked token
      await expect(
        authService.validateToken(authToken.token)
      ).rejects.toThrow('Token has been revoked');
    });
  });

  describe('logout', () => {
    it('should revoke a token', async () => {
      // Create a test teacher and login
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await authService.hashPassword('password123');
      const teacher = teacherRepo.create({
        id: randomUUID(),
        username: 'teacher1',
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const authToken = await authService.login({
        username: 'teacher1',
        password: 'password123'
      });

      // Logout should not throw
      await expect(authService.logout(authToken.token)).resolves.not.toThrow();

      // Token should be revoked
      await expect(
        authService.validateToken(authToken.token)
      ).rejects.toThrow('Token has been revoked');
    });
  });

  describe('hasRole', () => {
    it('should return true for teacher with TEACHER role', async () => {
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await authService.hashPassword('password123');
      const teacher = teacherRepo.create({
        id: randomUUID(),
        username: 'teacher1',
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const hasRole = await authService.hasRole(teacher.id, Role.TEACHER);
      expect(hasRole).toBe(true);
    });

    it('should return false for teacher with PARENT role', async () => {
      const teacherRepo = AppDataSource.getRepository(Teacher);
      const passwordHash = await authService.hashPassword('password123');
      const teacher = teacherRepo.create({
        id: randomUUID(),
        username: 'teacher1',
        fullName: 'John Teacher',
        email: 'teacher@test.com',
        passwordHash
      });
      await teacherRepo.save(teacher);

      const hasRole = await authService.hasRole(teacher.id, Role.PARENT);
      expect(hasRole).toBe(false);
    });

    it('should return true for parent with PARENT role', async () => {
      const parentRepo = AppDataSource.getRepository(Parent);
      const passwordHash = await authService.hashPassword('password123');
      const parent = parentRepo.create({
        id: randomUUID(),
        username: 'parent1',
        fullName: 'Jane Parent',
        email: 'parent@test.com',
        passwordHash
      });
      await parentRepo.save(parent);

      const hasRole = await authService.hasRole(parent.id, Role.PARENT);
      expect(hasRole).toBe(true);
    });
  });
});
