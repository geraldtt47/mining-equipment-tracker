/** Canonical local infra images — Compose defaults use the same values via ${VAR:-…} in YAML. */

export const POSTGRES_IMAGE = "pgvector/pgvector:pg16";

/** S3-compatible MinIO fork; drop-in for removed docker.io/minio/minio. */
export const MINIO_SERVER_IMAGE =
  "docker.io/pgsty/silo:RELEASE.2026-09-16T00-00-00Z@sha256:635197cb9f36d01bee221d34d1c7d7960f6a95c48b0b6c01d99cd13bdae51a46";

export const MINIO_MC_IMAGE = "docker.io/pgsty/mc:RELEASE.2026-09-16T00-00-00Z";

export const MINIO_IMAGE_MIGRATION_HINT =
  "Official minio/minio and minio/mc were removed from Docker Hub. Local compose defaults to pgsty/silo and pgsty/mc — see compose/README.md or set MINIO_SERVER_IMAGE / MINIO_MC_IMAGE in .env.";
