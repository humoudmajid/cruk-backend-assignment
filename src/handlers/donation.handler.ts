import {
    APIGatewayProxyEvent,
    APIGatewayProxyResult
  } from 'aws-lambda';
  import { DonationService } from '../services/donation.service';
  
  export function createDonationHandler(service: DonationService) {
    return async (
      event: APIGatewayProxyEvent
    ): Promise<APIGatewayProxyResult> => {
      try {
        if (event.httpMethod === 'POST') {
          let body;
  
          try {
            body = JSON.parse(event.body ?? '{}');
          } catch {
            return {
              statusCode: 400,
              body: JSON.stringify({ error: 'Invalid JSON body' })
            };
          }
  
          const userId = body?.userId;
  
          if (typeof userId !== 'string' || !userId.trim()) {
            return {
              statusCode: 400,
              body: JSON.stringify({ error: 'A valid userId is required' })
            };
          }
  
          const count = await service.recordDonation(userId);
  
          return {
            statusCode: 201,
            body: JSON.stringify({
              userId,
              donationCount: count
            })
          };
        }
  
        if (event.httpMethod === 'GET') {
          const userId = event.pathParameters?.userId;
  
          if (typeof userId !== 'string' || !userId.trim()) {
            return {
              statusCode: 400,
              body: JSON.stringify({ error: 'A valid userId is required' })
            };
          }
  
          const count = await service.getDonationCount(userId);
  
          return {
            statusCode: 200,
            body: JSON.stringify({
              userId,
              donationCount: count
            })
          };
        }
  
        return {
          statusCode: 405,
          body: JSON.stringify({ error: 'Method not allowed' })
        };
  
      } catch (error) {
        console.error(JSON.stringify({
          level: 'error',
          message: 'Failed to process donation request',
          error: error instanceof Error
            ? error.message
            : 'Unknown error'
        }));
  
        return {
          statusCode: 500,
          body: JSON.stringify({
            error: 'Internal server error'
          })
        };
      }
    };
  }