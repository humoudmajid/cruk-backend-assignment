import {
    DynamoDBDocumentClient,
    UpdateCommand,
    GetCommand
  } from '@aws-sdk/lib-dynamodb';
  
  import { DynamoDBDonationRepository } from '../src/repositories/dynamodb-donation.repository';
  
  describe('DynamoDBDonationRepository', () => {
    let send: jest.Mock;
    let repository: DynamoDBDonationRepository;
  
    beforeEach(() => {
      send = jest.fn();
  
      const client = {
        send
      } as unknown as DynamoDBDocumentClient;
  
      repository = new DynamoDBDonationRepository(
        client,
        'DonationsTable'
      );
    });
  
    test('increments donation count atomically', async () => {
      send.mockResolvedValue({
        Attributes: {
          donationCount: 2
        }
      });
  
      const count = await repository.incrementDonationCount('user-1');
  
      expect(count).toBe(2);
  
      const command = send.mock.calls[0][0];
  
      expect(command).toBeInstanceOf(UpdateCommand);
  
      expect(command.input).toEqual({
        TableName: 'DonationsTable',
        Key: {
          userId: 'user-1'
        },
        UpdateExpression: 'ADD donationCount :increment',
        ExpressionAttributeValues: {
          ':increment': 1
        },
        ReturnValues: 'UPDATED_NEW'
      });
    });
  
    test('returns the existing donation count', async () => {
      send.mockResolvedValue({
        Item: {
          userId: 'user-1',
          donationCount: 3
        }
      });
  
      const count = await repository.getDonationCount('user-1');
  
      expect(count).toBe(3);
  
      const command = send.mock.calls[0][0];
  
      expect(command).toBeInstanceOf(GetCommand);
  
      expect(command.input).toEqual({
        TableName: 'DonationsTable',
        Key: {
          userId: 'user-1'
        },
        ConsistentRead: true
      });
    });
  
    test('returns zero when the user does not exist', async () => {
      send.mockResolvedValue({});
  
      const count = await repository.getDonationCount('user-1');
  
      expect(count).toBe(0);
    });
  
    test('propagates database errors', async () => {
      send.mockRejectedValue(
        new Error('DynamoDB unavailable')
      );
  
      await expect(
        repository.incrementDonationCount('user-1')
      ).rejects.toThrow('DynamoDB unavailable');
    });
  });