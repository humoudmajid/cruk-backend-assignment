# Donation Notification Service

## Overview

A serverless donation notification service built with Node.js, TypeScript and AWS CDK.

The service records donations, maintains a donation count for each user and publishes a special thank-you notification when a user makes their second or subsequent donation.

## Architecture

```text
                 Client
                   |
                   v
              API Gateway
                   |
                   v
              AWS Lambda
                   |
            Donation Handler
                   |
            Donation Service
              /          \
             v            v
        Repository    Notification Service
             |            |
             v            v
         DynamoDB       AWS SNS
```

### AWS Services

- **API Gateway:** Exposes REST API endpoints to clients.
- **AWS Lambda:** Executes the application logic without requiring a dedicated server.
- **DynamoDB:** Persists donation counts using the user ID as the partition key.
- **SNS:** Publishes thank-you notifications.
- **CloudWatch:** Provides access to Lambda execution logs after deployment.
- **IAM:** Grants the Lambda function access to the required DynamoDB table and SNS topic.
- **AWS CDK:** Defines and provisions infrastructure as code.

## Project Structure

```text
src/
├── handlers/
│   └── donation.handler.ts
├── repositories/
│   ├── donation.repository.ts
│   ├── in-memory-donation.repository.ts
│   └── dynamodb-donation.repository.ts
├── services/
│   ├── donation.service.ts
│   ├── notification.service.ts
│   └── sns-notification.service.ts
└── index.ts

lib/
└── recruitment-nodejs-test-stack.ts

test/
├── donation.handler.test.ts
├── donation.service.test.ts
├── dynamodb-donation.repository.test.ts
├── sns-notification.service.test.ts
└── recruitment-nodejs-test.test.ts
```

The application separates HTTP request handling, business logic, data persistence and notification delivery.

## Prerequisites

- Node.js 22 or 24
- npm 10 or 11
- AWS credentials and appropriate permissions if deploying

The application was developed and tested locally using Node.js 24.14.0 and npm 11.9.0. The configured Lambda runtime is Node.js 22.

## Installation

```bash
npm ci
```

## Build

```bash
npm run build
```

TypeScript is compiled and checked for type errors.

## Testing

```bash
npm test -- --runInBand
```

The project contains 23 tests across five test suites.

| Test suite | Tests |
|---|---:|
| Donation service | 5 |
| API handler | 6 |
| DynamoDB repository | 4 |
| SNS notification service | 2 |
| CDK infrastructure | 6 |
| Total | 23 |

Tests cover:

- Donation counting and notification thresholds.
- Isolation of donation counts between users.
- Request validation and malformed JSON.
- API error handling.
- DynamoDB command construction.
- SNS message construction.
- AWS service failure propagation.
- Infrastructure resource configuration.

AWS SDK clients are mocked, allowing application tests to run without AWS credentials or live infrastructure.

## API Documentation

### POST /donations

Records a donation for a user.

Request body:

```json
{
  "userId": "user-1"
}
```

Example response — HTTP 201:

```json
{
  "userId": "user-1",
  "donationCount": 2
}
```

When the donation count reaches two or more, the service publishes a thank-you notification to SNS.

### GET /donations/{userId}

Retrieves the current donation count for a user.

Example:

```text
GET /donations/user-1
```

Response — HTTP 200:

```json
{
  "userId": "user-1",
  "donationCount": 2
}
```

Users without recorded donations receive a count of zero.

### Error Responses

| Status code | Description |
|---|---|
| 400 | Missing or invalid user ID, or malformed JSON |
| 405 | Unsupported HTTP method received by the handler |
| 500 | Unexpected internal service failure |

Unexpected errors are recorded using structured JSON logging.

## Deployment

The infrastructure is defined using AWS CDK v2.

### Synthesise Infrastructure

```bash
npm run cdk -- synth
```

This generates the CloudFormation template and bundles the Lambda application using esbuild.

### Bootstrap AWS Environment

With AWS credentials and the target region configured:

```bash
npm run cdk -- bootstrap
```

Bootstrapping is required for AWS environments that have not previously been bootstrapped for CDK.

### Deploy

```bash
npm run cdk -- deploy
```

The deployment outputs the API Gateway URL.

### Example API Requests

Replace the placeholder with the deployed API URL, without a trailing slash.

```bash
API_URL="YOUR_DEPLOYED_API_URL"
```

Record a donation:

```bash
curl -X POST "$API_URL/donations" \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-1"}'
```

Retrieve the donation count:

```bash
curl "$API_URL/donations/user-1"
```

### Remove Infrastructure

```bash
npm run cdk -- destroy
```

The DynamoDB table uses a RETAIN removal policy to prevent accidental data loss. It must be removed separately if no longer required.

Deploying resources may incur AWS charges.

## Design Decisions

### Serverless Architecture

Lambda, API Gateway and DynamoDB reduce infrastructure management overhead and provide a scalable foundation for a relatively small service.

### Atomic Donation Increments

DynamoDB's atomic ADD operation increments the donation count without requiring a separate read-modify-write operation.

This prevents lost updates when multiple donation requests for the same user are processed concurrently.

The updated count is returned directly by DynamoDB.

### Strongly Consistent Reads

The repository uses strongly consistent reads when retrieving donation counts to reduce the risk of returning stale information following a successful write.

### Dependency Injection

The donation service receives repository and notification service implementations through its constructor.

This allows business logic to remain independent of specific AWS services and simplifies unit testing.

### Repository Pattern

The repository interface separates persistence logic from business logic.

Both in-memory and DynamoDB implementations are provided.

### Structured Logging

Unexpected errors are logged as JSON, making them easier to search and analyse through logging systems such as CloudWatch.

### Environment Variables

The Lambda function receives the DynamoDB table name and SNS topic ARN through environment variables configured by CDK.

AWS clients are initialised outside the request handler to allow reuse across warm Lambda invocations.

## Assumptions

- Every valid POST request represents a new donation.
- A thank-you notification is published for the second donation and every subsequent donation.
- Only donation counts are required; individual donation amounts and transaction histories are outside the scope.
- Authentication and authorisation are excluded in accordance with the assignment requirements.
- Notification delivery is represented by publishing a message to SNS.

## Limitations and Future Improvements

### Idempotency

Repeated POST requests currently increment the donation count again.

A production implementation should introduce unique donation identifiers and idempotency checks to prevent duplicate processing.

### Notification Reliability

The donation count is updated before the SNS notification is published.

If SNS publishing fails, the donation count remains persisted. Retrying the original request could therefore result in an additional increment.

A transactional outbox or DynamoDB Streams-based approach could improve reliability by separating donation recording from notification processing.

### Notification Delivery

The infrastructure creates an SNS topic but does not configure a subscriber.

An appropriate subscriber or notification delivery service would be required to deliver messages to individual donors.

### Security

Authentication, authorisation, rate limiting and appropriate access controls should be considered before exposing the service publicly in production.

Browser-based cross-origin clients would also require an appropriate CORS configuration.

### Integration Testing

The application has been compiled, tested locally and successfully synthesised using AWS CDK.

It has not been deployed to AWS. Live integration testing would be required to verify end-to-end behaviour, IAM permissions and notification delivery.

### Monitoring

Production improvements could include CloudWatch alarms, operational metrics, distributed tracing and request correlation identifiers.

## Dependency Management

The original starter project contained a TypeScript and ts-jest compatibility issue. TypeScript was pinned to a compatible version, and the infrastructure was migrated to AWS CDK v2.

Compatible security updates were applied using npm audit fix.

At the time of development:

- Production dependency audit: zero reported vulnerabilities.
- Full dependency audit: 18 moderate vulnerabilities associated with development dependencies.

The remaining findings relate to Jest's transitive dependencies. The suggested forced dependency change was not applied to avoid introducing unnecessary compatibility risks.

All 23 tests passed following the dependency updates.

## Development Approach

The implementation was developed incrementally, beginning with dependency compatibility, followed by business logic, API handling, AWS integrations, infrastructure and testing.

The Git commit history documents these individual development milestones.