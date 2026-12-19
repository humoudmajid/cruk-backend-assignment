import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { NotificationService } from './notification.service';

export class SNSNotificationService implements NotificationService {
  constructor(
    private client: SNSClient,
    private topicArn: string
  ) {}

  async sendThankYou(userId: string): Promise<void> {
    await this.client.send(
      new PublishCommand({
        TopicArn: this.topicArn,
        Subject: 'Thank you for your donation',
        Message: JSON.stringify({
          userId,
          message: 'Thank you for your continued support!'
        })
      })
    );
  }
}