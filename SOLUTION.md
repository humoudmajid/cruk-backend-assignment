# Donation Notification Service

A serverless API built with Node.js, TypeScript and AWS CDK. The service records donations and publishes a thank-you notification when a user makes their second or subsequent donation.

## Architecture

```text
Client → API Gateway → Lambda
                          |
                   Donation Service
                     /          \
                DynamoDB        SNS
```

The application separates HTTP handling, business logic, persistence and notification publishing. Infrastructure is managed using AWS CDK v2.

## Project Structure

```text
src/
├── handlers/
├── repositories/
├── services/
└── index.ts
lib/     # CDK infrastructure
test/    # Automated tests
```

## Getting Started

Requirements: Node.js 22 or 24 and npm 10 or 11.

```bash
npm ci
npm run build
npm test -- --runInBand
```

## API Endpoints

### POST /donations

Records a donation.

Request:

```json
{
  "userId": "user-1"
}
```

Response — HTTP 201:

```json
{
  "userId": "user-1",
  "donationCount": 2
}
```

A thank-you notification is published when the count is two or greater.

### GET /donations/{userId}

Returns the current donation count with HTTP 200. Users without recorded donations receive a count of zero.

### Error Handling

- 400 — Invalid user ID or malformed JSON.
- 405 — Unsupported HTTP method received by the handler.
- 500 — Unexpected internal failure.

Unexpected errors are recorded using structured JSON logging.

## Testing

All 23 automated tests pass across five suites:

| Suite | Tests |
|---|---:|
| Donation service | 5 |
| API handler | 6 |
| DynamoDB repository | 4 |
| SNS notification service | 2 |
| CDK infrastructure | 6 |

AWS SDK clients are mocked, allowing tests to run without live infrastructure.

## Deployment

Configure AWS credentials and the target region before running:

```bash
npm run cdk -- synth
npm run cdk -- bootstrap
npm run cdk -- deploy
```

Bootstrapping is only required for environments not previously prepared for CDK.

The deployment outputs the API Gateway URL.

```bash
API_URL="YOUR_DEPLOYED_API_URL"

curl -X POST "$API_URL/donations" \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-1"}'

curl "$API_URL/donations/user-1"
```

Remove infrastructure using:

```bash
npm run cdk -- destroy
```

The DynamoDB table is retained to prevent accidental data loss. AWS resources may incur charges.

## Design Decisions

- **Serverless:** Reduces infrastructure management and supports variable demand.
- **DynamoDB:** Atomic increments prevent lost updates during concurrent requests. Strongly consistent reads provide current donation counts.
- **Dependency injection:** Keeps business logic independent of AWS implementations and simplifies testing.
- **SNS:** Separates notification publishing from delivery.
- **Configuration:** Environment variables provide resource identifiers, while AWS clients are reused across warm Lambda invocations.

## Assumptions

- Every valid POST represents a new donation.
- Notifications are published for the second and every subsequent donation.
- Individual donation amounts and transaction histories are outside scope.
- Authentication and authorisation are not required for this assignment.

## Limitations and Future Improvements

- **Idempotency:** Introduce unique donation IDs to prevent duplicate processing.
- **Reliability:** Use a transactional outbox or DynamoDB Streams to address partial failures between database updates and SNS publishing.
- **Delivery:** Configure an SNS subscriber to deliver notifications to donors.
- **Security:** Introduce authentication, authorisation, rate limiting and appropriate CORS configuration.
- **Monitoring:** Add operational metrics and CloudWatch alarms.
- **Integration testing:** The application has been built, tested and synthesised locally but has not been deployed to AWS.

## Dependency Management

The starter project's TypeScript compatibility issue was resolved, and the infrastructure was migrated to CDK v2.

The final production dependency audit reported zero vulnerabilities. Eighteen moderate development dependency vulnerabilities remain; forced updates were avoided due to compatibility risks.
