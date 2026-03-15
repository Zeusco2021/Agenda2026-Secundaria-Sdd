import * as fc from 'fast-check';
import { AuthService } from '../../src/modules/auth/auth.service';
import { AppDataSource } from '../../src/config/database';
import { Teacher } from '../../src/models/Teacher';
import { Parent } from '../../src/models/Parent';
import { Role } from '../../src/models/User';
import { randomUUID } from 'crypto';

// Property-based tests for authentication module
describe('Authentication Module - Property Tests', () => {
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
    // Use query runner to execute TRUNCATE with CASCADE to handle foreign keys
    const queryRunner = AppDataSource.createQueryRunner();
    try {
      await queryRunner.query('TRUNCATE TABLE teachers, parents RESTART IDENTITY CASCADE');
    } catch (error) {
      // If tables don't exist yet, ignore the error
      console.log('Warning: Could not truncate tables:', error);
    } finally {
      await queryRunner.release();
    }
  });

  // Arbitrary generator for valid user data
  const arbitraryValidUser = () => fc.record({
    username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `user_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`),
    password: fc.string({ minLength: 8, maxLength: 30 }),
    role: fc.constantFrom(Role.TEACHER, Role.PARENT),
    fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
    email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`)
  });

  /**
   * **Validates: Requirements 1.1**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 1: Autenticación con credenciales válidas retorna token con rol correcto
   * 
   * Property: For ANY user with valid credentials, authentication returns a token containing 
   * the correct role (TEACHER or PARENT) associated with that user.
   */
  test('Property 1: Autenticación con credenciales válidas retorna token con rol correcto', async () => {
    // First verify database connection works
    expect(AppDataSource.isInitialized).toBe(true);

    await fc.assert(
      fc.asyncProperty(
        arbitraryValidUser(),
        async (userData) => {
          // Create user in database based on role
          const userId = randomUUID();
          const passwordHash = await authService.hashPassword(userData.password);

          try {
            if (userData.role === Role.TEACHER) {
              const teacherRepo = AppDataSource.getRepository(Teacher);
              const teacher = teacherRepo.create({
                id: userId,
                username: userData.username,
                fullName: userData.fullName,
                email: userData.email,
                passwordHash
              });
              await teacherRepo.save(teacher);
            } else {
              const parentRepo = AppDataSource.getRepository(Parent);
              const parent = parentRepo.create({
                id: userId,
                username: userData.username,
                fullName: userData.fullName,
                email: userData.email,
                passwordHash
              });
              await parentRepo.save(parent);
            }

            // Authenticate with valid credentials
            const authToken = await authService.login({
              username: userData.username,
              password: userData.password
            });

            // Verify token contains correct role
            expect(authToken.token).toBeDefined();
            expect(authToken.role).toBe(userData.role);
            expect(authToken.userId).toBe(userId);
            expect(authToken.expiresAt).toBeInstanceOf(Date);
            expect(authToken.expiresAt.getTime()).toBeGreaterThan(Date.now());
          } finally {
            // Clean up for next iteration
            try {
              if (userData.role === Role.TEACHER) {
                const teacherRepo = AppDataSource.getRepository(Teacher);
                await teacherRepo.delete(userId);
              } else {
                const parentRepo = AppDataSource.getRepository(Parent);
                await parentRepo.delete(userId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 60000); // 60 second timeout for property-based test

  /**
   * **Validates: Requirements 1.2**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 2: Credenciales inválidas son rechazadas
   * 
   * Property: For ANY set of credentials that do not correspond to an existing user or have 
   * an incorrect password, the system must reject authentication and return an error.
   */
  test('Property 2: Credenciales inválidas son rechazadas', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    // Type definitions for different scenarios
    type NonExistentUserScenario = {
      scenario: 'non-existent-user';
      username: string;
      password: string;
    };

    type WrongPasswordScenario = {
      scenario: 'wrong-password';
      username: string;
      correctPassword: string;
      wrongPassword: string;
      role: Role;
      fullName: string;
      email: string;
    };

    type InvalidCredentialsScenario = NonExistentUserScenario | WrongPasswordScenario;

    // Generator for invalid credentials scenarios
    const arbitraryInvalidCredentials: fc.Arbitrary<InvalidCredentialsScenario> = fc.oneof(
      // Scenario 1: Non-existent username with any password
      fc.record({
        username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `nonexistent_${s}_${Date.now()}_${Math.random().toString(36).substring(7)}`),
        password: fc.string({ minLength: 8, maxLength: 30 }),
        scenario: fc.constant('non-existent-user' as const)
      }),
      // Scenario 2: Existing user with wrong password
      fc.record({
        username: fc.string({ minLength: 3, maxLength: 20 }).map(s => `user_${s.replace(/[^a-zA-Z0-9]/g, 'a')}_${Date.now()}_${Math.random().toString(36).substring(7)}`),
        correctPassword: fc.string({ minLength: 8, maxLength: 30 }),
        wrongPassword: fc.string({ minLength: 8, maxLength: 30 }),
        role: fc.constantFrom(Role.TEACHER, Role.PARENT),
        fullName: fc.string({ minLength: 5, maxLength: 50 }).map(s => s.replace(/[^a-zA-Z\s]/g, 'A')),
        email: fc.emailAddress().map(e => `${Date.now()}_${Math.random().toString(36).substring(7)}_${e}`),
        scenario: fc.constant('wrong-password' as const)
      })
    );

    await fc.assert(
      fc.asyncProperty(
        arbitraryInvalidCredentials,
        async (invalidCreds) => {
          let userId: string | null = null;

          try {
            if (invalidCreds.scenario === 'wrong-password') {
              // TypeScript now knows this is WrongPasswordScenario
              const creds = invalidCreds as WrongPasswordScenario;
              
              // Create a user with correct password
              userId = randomUUID();
              const passwordHash = await authService.hashPassword(creds.correctPassword);

              if (creds.role === Role.TEACHER) {
                const teacherRepo = AppDataSource.getRepository(Teacher);
                const teacher = teacherRepo.create({
                  id: userId,
                  username: creds.username,
                  fullName: creds.fullName,
                  email: creds.email,
                  passwordHash
                });
                await teacherRepo.save(teacher);
              } else {
                const parentRepo = AppDataSource.getRepository(Parent);
                const parent = parentRepo.create({
                  id: userId,
                  username: creds.username,
                  fullName: creds.fullName,
                  email: creds.email,
                  passwordHash
                });
                await parentRepo.save(parent);
              }

              // Try to authenticate with wrong password
              await expect(authService.login({
                username: creds.username,
                password: creds.wrongPassword
              })).rejects.toThrow('Invalid credentials');
            } else {
              // TypeScript now knows this is NonExistentUserScenario
              const creds = invalidCreds as NonExistentUserScenario;
              
              // Try to authenticate with non-existent username
              await expect(authService.login({
                username: creds.username,
                password: creds.password
              })).rejects.toThrow('Invalid credentials');
            }
          } finally {
            // Clean up if user was created
            if (userId && invalidCreds.scenario === 'wrong-password') {
              const creds = invalidCreds as WrongPasswordScenario;
              try {
                if (creds.role === Role.TEACHER) {
                  const teacherRepo = AppDataSource.getRepository(Teacher);
                  await teacherRepo.delete(userId);
                } else {
                  const parentRepo = AppDataSource.getRepository(Parent);
                  await parentRepo.delete(userId);
                }
              } catch (cleanupError) {
                // Ignore cleanup errors
              }
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 60000); // 60 second timeout for property-based test

  /**
   * **Validates: Requirements 1.4**
   * 
   * Feature: agenda-escolar-padres-maestros, Property 3: Logout revoca el acceso
   * 
   * Property: For ANY active session, after executing logout, any attempt to access 
   * with the revoked token must fail with authentication error.
   */
  test('Property 3: Logout revoca el acceso', async () => {
    expect(AppDataSource.isInitialized).toBe(true);

    await fc.assert(
      fc.asyncProperty(
        arbitraryValidUser(),
        async (userData) => {
          // Create user in database based on role
          const userId = randomUUID();
          const passwordHash = await authService.hashPassword(userData.password);

          try {
            if (userData.role === Role.TEACHER) {
              const teacherRepo = AppDataSource.getRepository(Teacher);
              const teacher = teacherRepo.create({
                id: userId,
                username: userData.username,
                fullName: userData.fullName,
                email: userData.email,
                passwordHash
              });
              await teacherRepo.save(teacher);
            } else {
              const parentRepo = AppDataSource.getRepository(Parent);
              const parent = parentRepo.create({
                id: userId,
                username: userData.username,
                fullName: userData.fullName,
                email: userData.email,
                passwordHash
              });
              await parentRepo.save(parent);
            }

            // Login to get a valid token
            const authToken = await authService.login({
              username: userData.username,
              password: userData.password
            });

            // Verify token is valid before logout
            const userInfoBeforeLogout = await authService.validateToken(authToken.token);
            expect(userInfoBeforeLogout.userId).toBe(userId);
            expect(userInfoBeforeLogout.role).toBe(userData.role);

            // Logout - revoke the token
            await authService.logout(authToken.token);

            // Verify that the token is now revoked and cannot be used
            await expect(authService.validateToken(authToken.token))
              .rejects.toThrow('Token has been revoked');
          } finally {
            // Clean up for next iteration
            try {
              if (userData.role === Role.TEACHER) {
                const teacherRepo = AppDataSource.getRepository(Teacher);
                await teacherRepo.delete(userId);
              } else {
                const parentRepo = AppDataSource.getRepository(Parent);
                await parentRepo.delete(userId);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  }, 60000); // 60 second timeout for property-based test
});
