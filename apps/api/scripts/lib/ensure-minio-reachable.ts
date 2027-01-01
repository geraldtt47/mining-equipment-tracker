import { HeadBucketCommand, ListBucketsCommand } from "@aws-sdk/client-s3"
import { S3Client } from "@aws-sdk/client-s3"

import {
  formatMinioConnectionHelp,
  resolveMinioConnectionSettings,
} from "../../src/lib/minio-config"

function createMinioClient(): S3Client {
  const { endpointUrl } = resolveMinioConnectionSettings()

  return new S3Client({
    region: process.env.MINIO_REGION ?? "us-east-1",
    endpoint: endpointUrl,
    forcePathStyle: process.env.MINIO_FORCE_PATH_STYLE !== "false",
    credentials: {
      accessKeyId: process.env.MINIO_ACCESS_KEY ?? "minioadmin",
      secretAccessKey: process.env.MINIO_SECRET_KEY ?? "minioadminpassword",
    },
  })
}

export async function ensureMinioReachable(): Promise<void> {
  const { bucketName, endpointUrl } = resolveMinioConnectionSettings()
  const client = createMinioClient()

  try {
    await client.send(new HeadBucketCommand({ Bucket: bucketName }))
  } catch (headError) {
    try {
      await client.send(new ListBucketsCommand({}))
      console.warn(
        `MinIO reachable at ${endpointUrl} but bucket "${bucketName}" was not found — create it in the MinIO console.`
      )
      return
    } catch {
      console.error(formatMinioConnectionHelp(headError))
      throw headError
    }
  }
}
