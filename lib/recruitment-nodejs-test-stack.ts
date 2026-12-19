import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as path from 'path';

export class RecruitmentNodejsTestStack extends cdk.Stack {
  constructor(
    scope: Construct,
    id: string,
    props?: cdk.StackProps
  ) {
    super(scope, id, props);

    const donationsTable = new dynamodb.Table(this, 'DonationsTable', {
      partitionKey: {
        name: 'userId',
        type: dynamodb.AttributeType.STRING
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN
    });

    const notificationTopic = new sns.Topic(this, 'NotificationTopic');

    const donationFunction = new nodejs.NodejsFunction(
      this,
      'DonationFunction',
      {
        runtime: lambda.Runtime.NODEJS_22_X,
        entry: path.join(__dirname, '../src/index.ts'),
        handler: 'handler',
        timeout: cdk.Duration.seconds(10),
        memorySize: 256,
        bundling: {
          bundleAwsSDK: true
        },
        environment: {
          DONATIONS_TABLE_NAME: donationsTable.tableName,
          NOTIFICATION_TOPIC_ARN: notificationTopic.topicArn
        }
      }
    );

    donationsTable.grantReadWriteData(donationFunction);
    notificationTopic.grantPublish(donationFunction);

    const api = new apigateway.RestApi(this, 'DonationApi', {
      restApiName: 'Donation API'
    });

    const integration = new apigateway.LambdaIntegration(
      donationFunction
    );

    const donations = api.root.addResource('donations');

    donations.addMethod('POST', integration);

    const userDonations = donations.addResource('{userId}');

    userDonations.addMethod('GET', integration);

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url
    });
  }
}