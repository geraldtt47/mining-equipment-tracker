export type MinioConnectionSettings = {
  endpointUrl: string
  bucketName: string
  useSsl: boolean
  host: string
  port: string
}

function stripUrlHost(value: string): string {
  return value.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

/**
 * Build the S3 API base URL for MinIO / S3-compatible storage.
 * Dokploy Traefik exposes HTTPS on 443 — not container port 9000.
 */
export function resolveMinioConnectionSettings(): MinioConnectionSettings {
  const useSsl = process.env.MINIO_USE_SSL === "true"
  const protocol = useSsl ? "https" : "http"
  const host = stripUrlHost(process.env.MINIO_ENDPOINT ?? "localhost")
  const port = process.env.MINIO_PORT ?? (useSsl ? "443" : "9000")
  const bucketName = process.env.MINIO_BUCKET_NAME ?? "conmon-inspections"

  const isDefaultPort =
    (useSsl && (port === "443" || port === "")) || (!useSsl && (port === "80" || port === ""))

  const endpointUrl = isDefaultPort
    ? `${protocol}://${host}`
    : `${protocol}://${host}:${port}`

  return {
    endpointUrl,
    bucketName,
    useSsl,
    host,
    port,
  }
}

export function formatMinioConnectionHelp(error: unknown): string {
  const settings = resolveMinioConnectionSettings()
  const message = error instanceof Error ? error.message : String(error)

  return [
    "MinIO connection failed.",
    `  Resolved API URL: ${settings.endpointUrl}`,
    `  Bucket: ${settings.bucketName}`,
    `  MINIO_ENDPOINT=${settings.host} MINIO_PORT=${settings.port} MINIO_USE_SSL=${settings.useSsl}`,
    "",
    "Production (Traefik HTTPS): MINIO_ENDPOINT=s3.mydomain.com, MINIO_PORT=443, MINIO_USE_SSL=true.",
    "Do not use container port 9000 from the ConMon app — only Traefik 443 is reachable.",
    "Ensure the MinIO compose stack is deployed and the bucket exists.",
    "",
    `Underlying error: ${message}`,
  ].join("\n")
}
