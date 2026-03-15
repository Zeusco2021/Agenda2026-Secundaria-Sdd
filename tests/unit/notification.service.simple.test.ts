import { NotificationService } from '../../src/modules/notifications/notification.service';
import { AppDataSource } from '../../src/config/database';

describe('NotificationService - Simple Test', () => {
  let notificationService: NotificationService;

  beforeAll(async () => {
    try {
      if (!AppDataSource.isInitialized) {
        await AppDataSource.initialize();
      }
      notificationService = new NotificationService();
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  });

  afterAll(async () => {
    try {
      if (AppDataSource.isInitialized) {
        await AppDataSource.destroy();
      }
    } catch (error) {
      console.error('Failed to destroy database:', error);
    }
  });

  it('should instantiate notification service', () => {
    expect(notificationService).toBeDefined();
  });
});
