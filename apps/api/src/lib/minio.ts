import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

import { resolveMinioConnectionSettings } from "./minio-config"

function getBucketName(): string {
  return resolveMinioConnectionSettings().bucketName
}

function getMinioClient(): S3Client {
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

export { formatMinioConnectionHelp, resolveMinioConnectionSettings } from "./minio-config"

export async function createPresignedPutUrl(
  storageKey: string,
  contentType = "image/webp"
): Promise<{
  uploadUrl: string
  storageKey: string
  expiresAt: string
}> {
  const expiresInSeconds = 15 * 60
  const command = new PutObjectCommand({
    Bucket: getBucketName(),
    Key: storageKey,
    ContentType: contentType,
  })
  const uploadUrl = await getSignedUrl(getMinioClient(), command, {
    expiresIn: expiresInSeconds,
  })

  return {
    uploadUrl,
    storageKey,
    expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
  }
}

export async function createPresignedGetUrl(storageKey: string): Promise<{
  viewUrl: string
  storageKey: string
  expiresAt: string
}> {
  const expiresInSeconds = 15 * 60
  const command = new GetObjectCommand({
    Bucket: getBucketName(),
    Key: storageKey,
  })
  const viewUrl = await getSignedUrl(getMinioClient(), command, {
    expiresIn: expiresInSeconds,
  })

  return {
    viewUrl,
    storageKey,
    expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
  }
}

export async function getObjectBytes(storageKey: string): Promise<Buffer> {
  const response = await getMinioClient().send(
    new GetObjectCommand({
      Bucket: getBucketName(),
      Key: storageKey,
    })
  )

  if (!response.Body) {
    throw new Error(`MinIO object missing body: ${storageKey}`)
  }

  return Buffer.from(await response.Body.transformToByteArray())
}

export async function putObjectBytes(input: {
  storageKey: string
  body: Buffer
  contentType: string
}): Promise<void> {
  await getMinioClient().send(
    new PutObjectCommand({
      Bucket: getBucketName(),
      Key: input.storageKey,
      Body: input.body,
      ContentType: input.contentType,
    })
  )
}

export async function getBucketUsageBytes(): Promise<number> {
  const { ListObjectsV2Command } = await import("@aws-sdk/client-s3")
  const client = getMinioClient()
  const bucket = getBucketName()
  let totalBytes = 0
  let continuationToken: string | undefined

  do {
    const listResponse = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: continuationToken,
      })
    )

    for (const object of listResponse.Contents ?? []) {
      totalBytes += object.Size ?? 0
    }

    continuationToken = listResponse.IsTruncated
      ? listResponse.NextContinuationToken
      : undefined
  } while (continuationToken)

  return totalBytes
}

export async function deleteObjectsByPrefix(prefix: string): Promise<number> {
  const { ListObjectsV2Command, DeleteObjectsCommand } = await import("@aws-sdk/client-s3")
  const client = getMinioClient()
  const bucket = getBucketName()
  let deletedCount = 0
  let continuationToken: string | undefined

  do {
    const listResponse = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      })
    )

    const keys =
      listResponse.Contents?.map((object) => object.Key).filter(
        (key): key is string => Boolean(key)
      ) ?? []

    if (keys.length > 0) {
      await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: keys.map((key) => ({ Key: key })),
          },
        })
      )
      deletedCount += keys.length
    }

    continuationToken = listResponse.IsTruncated
      ? listResponse.NextContinuationToken
      : undefined
  } while (continuationToken)

  return deletedCount
}
