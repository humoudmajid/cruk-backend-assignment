import * as cdk from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { RecruitmentNodejsTestStack } from '../lib/recruitment-nodejs-test-stack';

describe('Donation Infrastructure', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();

    const stack = new RecruitmentNodejsTestStack(
      app,
      'MyTestStack'
    );

    template = Template.fromStack(stack);
  });

  test('creates a DynamoDB donations table', () => {
    template.resourceCountIs('AWS::DynamoDB::Table', 1);

    template.hasResourceProperties('AWS::DynamoDB::Table', {
      BillingMode: 'PAY_PER_REQUEST',
      KeySchema: [
        {
          AttributeName: 'userId',
          KeyType: 'HASH'
        }
      ]
    });
  });

  test('creates an SNS notification topic', () => {
    template.resourceCountIs('AWS::SNS::Topic', 1);
  });

  test('creates a Lambda function with environment variables', () => {
    template.resourceCountIs('AWS::Lambda::Function', 1);

    template.hasResourceProperties('AWS::Lambda::Function', {
      Runtime: 'nodejs22.x',
      Handler: 'index.handler',
      Environment: {
        Variables: {
          DONATIONS_TABLE_NAME: Match.anyValue(),
          NOTIFICATION_TOPIC_ARN: Match.anyValue()
        }
      }
    });
  });

  test('creates an API Gateway REST API', () => {
    template.resourceCountIs('AWS::ApiGateway::RestApi', 1);
  });

  test('creates a POST endpoint', () => {
    template.hasResourceProperties('AWS::ApiGateway::Method', {
      HttpMethod: 'POST',
      Integration: {
        Type: 'AWS_PROXY'
      }
    });
  });

  test('creates a GET endpoint', () => {
    template.hasResourceProperties('AWS::ApiGateway::Method', {
      HttpMethod: 'GET',
      Integration: {
        Type: 'AWS_PROXY'
      }
    });
  });
});