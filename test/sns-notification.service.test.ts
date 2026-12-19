import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { SNSNotificationService } from '../src/services/sns-notification.service';

describe('SNSNotificationService', () => {
  let send: jest.Mock;
  let service: SNSNotificationService;

  const topicArn = 'arn:aws:sns:eu-west-2:123456789012:DonationTopic';

  beforeEach(() => {
    send = jest.fn();

    const client = {
      send
    } as unknown as SNSClient;

    service = new SNSNotificationService(client, topicArn);
  });

  test('publishes a thank-you message to SNS', async () => {
    send.mockResolvedValue({
      MessageId: 'message-1'
    });

    await service.sendThankYou('user-1');

    expect(send).toHaveBeenCalledTimes(1);

    const command = send.mock.calls[0][0];

    expect(command).toBeInstanceOf(PublishCommand);

    expect(command.input).toEqual({
      TopicArn: topicArn,
      Subject: 'Thank you for your donation',
      Message: JSON.stringify({
        userId: 'user-1',
        message: 'Thank you for your continued support!'
      })
    });
  });

  test('propagates notification errors', async () => {
    send.mockRejectedValue(
      new Error('SNS unavailable')
    );

    await expect(
      service.sendThankYou('user-1')
    ).rejects.toThrow('SNS unavailable');
  });
});