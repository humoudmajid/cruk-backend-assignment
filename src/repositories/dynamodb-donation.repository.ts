import {
    DynamoDBDocumentClient,
    UpdateCommand,
    GetCommand
  } from '@aws-sdk/lib-dynamodb';
  import { DonationRepository } from './donation.repository';
  
  export class DynamoDBDonationRepository
    implements DonationRepository {
  
    constructor(
      private client: DynamoDBDocumentClient,
      private tableName: string
    ) {}
  
    async incrementDonationCount(userId: string): Promise<number> {
      const result = await this.client.send(
        new UpdateCommand({
          TableName: this.tableName,
          Key: { userId },
          UpdateExpression: 'ADD donationCount :increment',
          ExpressionAttributeValues: {
            ':increment': 1
          },
          ReturnValues: 'UPDATED_NEW'
        })
      );
  
      return result.Attributes!.donationCount;
    }
  
    async getDonationCount(userId: string): Promise<number> {
      const result = await this.client.send(
        new GetCommand({
          TableName: this.tableName,
          Key: { userId },
          ConsistentRead: true
        })
      );
  
      return result.Item?.donationCount ?? 0;
    }
  }