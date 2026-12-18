export interface NotificationService {
    sendThankYou(userId: string): Promise<void>;
  }