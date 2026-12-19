import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { SNSClient } from '@aws-sdk/client-sns';

import { DynamoDBDonationRepository } from './repositories/dynamodb-donation.repository';
import { SNSNotificationService } from './services/sns-notification.service';
import { DonationService } from './services/donation.service';
import { createDonationHandler } from './handlers/donation.handler';

const tableName = process.env.DONATIONS_TABLE_NAME;
const topicArn = process.env.NOTIFICATION_TOPIC_ARN;

if (!tableName || !topicArn) {
  throw new Error('Missing required environment variables');
}

const dynamoClient = DynamoDBDocumentClient.from(
  new DynamoDBClient({})
);

const snsClient = new SNSClient({});

const repository = new DynamoDBDonationRepository(
  dynamoClient,
  tableName
);

const notificationService = new SNSNotificationService(
  snsClient,
  topicArn
);

const donationService = new DonationService(
  repository,
  notificationService
);

export const handler = createDonationHandler(donationService);