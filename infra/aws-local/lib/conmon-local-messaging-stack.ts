import * as cdk from "aws-cdk-lib"
import * as sns from "aws-cdk-lib/aws-sns"
import * as subs from "aws-cdk-lib/aws-sns-subscriptions"
import * as sqs from "aws-cdk-lib/aws-sqs"
import type { Construct } from "constructs"

export class ConmonLocalMessagingStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props)

    const deadLetterQueue = new sqs.Queue(this, "ConmonLocalWorkDlq", {
      queueName: "conmon-local-work-dlq",
      retentionPeriod: cdk.Duration.days(14),
    })

    const workQueue = new sqs.Queue(this, "ConmonLocalWorkQueue", {
      queueName: "conmon-local-work",
      visibilityTimeout: cdk.Duration.seconds(60),
      deadLetterQueue: {
        queue: deadLetterQueue,
        maxReceiveCount: 3,
      },
    })

    const eventsTopic = new sns.Topic(this, "ConmonLocalEventsTopic", {
      topicName: "conmon-local-events",
    })

    eventsTopic.addSubscription(new subs.SqsSubscription(workQueue))

    new cdk.CfnOutput(this, "EventsTopicArn", {
      value: eventsTopic.topicArn,
      description: "SNS topic for local demo events",
    })

    new cdk.CfnOutput(this, "WorkQueueUrl", {
      value: workQueue.queueUrl,
      description: "Primary SQS work queue URL",
    })

    new cdk.CfnOutput(this, "WorkQueueArn", {
      value: workQueue.queueArn,
      description: "Primary SQS work queue ARN",
    })

    new cdk.CfnOutput(this, "WorkDlqUrl", {
      value: deadLetterQueue.queueUrl,
      description: "Dead-letter queue URL",
    })
  }
}
