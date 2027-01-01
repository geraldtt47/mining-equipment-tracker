#!/usr/bin/env node
import * as cdk from "aws-cdk-lib"
import { ConmonLocalMessagingStack } from "../lib/conmon-local-messaging-stack"

const app = new cdk.App()

new ConmonLocalMessagingStack(app, "ConmonLocalMessagingStack", {
  env: {
    account: "000000000000",
    region: process.env.AWS_DEFAULT_REGION ?? "us-east-1",
  },
})
