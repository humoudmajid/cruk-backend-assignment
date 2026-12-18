import { APIGatewayProxyEvent } from 'aws-lambda';
import { createDonationHandler } from '../src/handlers/donation.handler';
import { DonationService } from '../src/services/donation.service';
import { InMemoryDonationRepository } from '../src/repositories/in-memory-donation.repository';

function createEvent(
  overrides: Partial<APIGatewayProxyEvent> = {}
): APIGatewayProxyEvent {
  return {
    httpMethod: 'POST',
    body: null,
    headers: {},
    multiValueHeaders: {},
    isBase64Encoded: false,
    path: '/donations',
    pathParameters: null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {} as APIGatewayProxyEvent['requestContext'],
    resource: '/donations',
    ...overrides
  };
}

describe('DonationHandler', () => {
  let handler: ReturnType<typeof createDonationHandler>;

  beforeEach(() => {
    const repository = new InMemoryDonationRepository();

    const notificationService = {
      sendThankYou: jest.fn().mockResolvedValue(undefined)
    };

    const service = new DonationService(
      repository,
      notificationService
    );

    handler = createDonationHandler(service);
  });

  test('returns 201 when a donation is recorded', async () => {
    const event = createEvent({
      httpMethod: 'POST',
      body: JSON.stringify({ userId: 'user-1' })
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(201);

    expect(JSON.parse(response.body)).toEqual({
      userId: 'user-1',
      donationCount: 1
    });
  });

  test('returns the correct donation count', async () => {
    await handler(createEvent({
      httpMethod: 'POST',
      body: JSON.stringify({ userId: 'user-1' })
    }));

    const response = await handler(createEvent({
      httpMethod: 'GET',
      path: '/donations/user-1',
      resource: '/donations/{userId}',
      pathParameters: { userId: 'user-1' }
    }));

    expect(response.statusCode).toBe(200);

    expect(JSON.parse(response.body)).toEqual({
      userId: 'user-1',
      donationCount: 1
    });
  });

  test('returns 400 when userId is missing', async () => {
    const response = await handler(createEvent({
      httpMethod: 'POST',
      body: JSON.stringify({})
    }));

    expect(response.statusCode).toBe(400);
  });

  test('returns 400 for invalid JSON', async () => {
    const response = await handler(createEvent({
      httpMethod: 'POST',
      body: 'invalid-json'
    }));

    expect(response.statusCode).toBe(400);
  });

  test('returns 405 for unsupported methods', async () => {
    const response = await handler(createEvent({
      httpMethod: 'DELETE'
    }));

    expect(response.statusCode).toBe(405);
  });

  test('returns 500 when the service fails', async () => {
    const repository = new InMemoryDonationRepository();

    jest.spyOn(repository, 'incrementDonationCount')
      .mockRejectedValue(new Error('Database unavailable'));

    const notificationService = {
      sendThankYou: jest.fn()
    };

    const service = new DonationService(
      repository,
      notificationService
    );

    const failingHandler = createDonationHandler(service);

    const response = await failingHandler(createEvent({
      httpMethod: 'POST',
      body: JSON.stringify({ userId: 'user-1' })
    }));

    expect(response.statusCode).toBe(500);
  });
});