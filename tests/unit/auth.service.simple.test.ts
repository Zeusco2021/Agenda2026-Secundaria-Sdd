import { AuthService } from '../../src/modules/auth/auth.service';
import * as bcrypt from 'bcrypt';

describe('AuthService - Simple Unit Tests', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
  });

  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const password = 'password123';
      const hash = await authService.hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should create different hashes for same password', async () => {
      const password = 'password123';
      const hash1 = await authService.hashPassword(password);
      const hash2 = await authService.hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });

    it('should create valid bcrypt hash', async () => {
      const password = 'password123';
      const hash = await authService.hashPassword(password);

      const isValid = await bcrypt.compare(password, hash);
      expect(isValid).toBe(true);
    });
  });

  describe('validateToken', () => {
    it('should reject invalid token format', async () => {
      await expect(
        authService.validateToken('invalid-token')
      ).rejects.toThrow('Invalid token');
    });

    it('should reject empty token', async () => {
      await expect(
        authService.validateToken('')
      ).rejects.toThrow();
    });
  });

  describe('logout', () => {
    it('should not throw when logging out with any token', async () => {
      await expect(
        authService.logout('some-token')
      ).resolves.not.toThrow();
    });

    it('should revoke token after logout', async () => {
      const token = 'test-token';
      await authService.logout(token);

      // Token should be in blacklist now
      await expect(
        authService.validateToken(token)
      ).rejects.toThrow('Token has been revoked');
    });
  });
});
