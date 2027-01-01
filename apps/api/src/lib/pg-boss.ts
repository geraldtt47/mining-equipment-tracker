import PgBoss from "pg-boss"

import {
  BATCH_VECTORIZE_ORG_JOB,
  GENERATE_EMBEDDING_JOB,
  PROCESS_INSPECTION_IMAGE_JOB,
  SEND_MANAGER_ALERT_JOB,
} from "./job-names"

const PG_BOSS_START_ATTEMPTS = 15
const PG_BOSS_RETRY_MS = 2000

let boss: PgBoss | null = null
let started = false

export function isPgBossStarted(): boolean {
  return started && boss != null
}

export function getPgBoss(): PgBoss | null {
  return boss
}

export async function startPgBoss(): Promise<void> {
  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    console.warn("[pg-boss] DATABASE_URL missing; workers not started")
    return
  }

  if (process.env.PG_BOSS_DISABLED === "true") {
    console.info("[pg-boss] disabled via PG_BOSS_DISABLED")
    return
  }

  const { sendManagerAlert } = await import("../workers/send-manager-alert")
  const { processInspectionImage } = await import("../workers/process-inspection-image")
  const { generateEmbedding } = await import("../workers/generate-embedding")
  const { batchVectorizeOrg } = await import("../workers/batch-vectorize-org")

  let lastError: unknown

  for (let attempt = 1; attempt <= PG_BOSS_START_ATTEMPTS; attempt++) {
    try {
      await connectAndRegisterWorkers(
        connectionString,
        sendManagerAlert,
        processInspectionImage,
        generateEmbedding,
        batchVectorizeOrg
      )
      started = true
      console.info("[pg-boss] started")
      return
    } catch (error) {
      lastError = error
      boss = null
      started = false

      if (!isConnectionRefused(error) || attempt === PG_BOSS_START_ATTEMPTS) {
        throw error
      }

      console.warn(
        `[pg-boss] Postgres not reachable on host port 5434 (attempt ${attempt}/${PG_BOSS_START_ATTEMPTS}). Start Docker Desktop, then bun run docker:infra:up.`
      )
      await delay(PG_BOSS_RETRY_MS)
    }
  }

  throw lastError
}

async function connectAndRegisterWorkers(
  connectionString: string,
  sendManagerAlert: (payload: { inspectionId?: string; breakdownReportId?: string }) => Promise<void>,
  processInspectionImage: (payload: { photoId: string }) => Promise<void>,
  generateEmbedding: (payload: { inspectionId: string }) => Promise<void>,
  batchVectorizeOrg: (payload: { organizationId: string }) => Promise<void>
): Promise<void> {
  const instance = new PgBoss({ connectionString, schema: "pgboss" })
  boss = instance

  instance.on("error", (error: Error) => {
    console.error("[pg-boss] runtime error", error)
  })

  await instance.start()
  await instance.createQueue(SEND_MANAGER_ALERT_JOB)
  await instance.createQueue(PROCESS_INSPECTION_IMAGE_JOB)
  await instance.createQueue(GENERATE_EMBEDDING_JOB)
  await instance.createQueue(BATCH_VECTORIZE_ORG_JOB)

  await instance.work(SEND_MANAGER_ALERT_JOB, async (jobs) => {
    for (const job of jobs) {
      await sendManagerAlert(job.data as { inspectionId?: string; breakdownReportId?: string })
    }
  })

  await instance.work(PROCESS_INSPECTION_IMAGE_JOB, async (jobs) => {
    for (const job of jobs) {
      await processInspectionImage(job.data as { photoId: string })
    }
  })

  await instance.work(GENERATE_EMBEDDING_JOB, async (jobs) => {
    for (const job of jobs) {
      await generateEmbedding(job.data as { inspectionId: string })
    }
  })

  await instance.work(BATCH_VECTORIZE_ORG_JOB, async (jobs) => {
    for (const job of jobs) {
      await batchVectorizeOrg(job.data as { organizationId: string })
    }
  })
}

export async function stopPgBoss(): Promise<void> {
  if (!boss) {
    return
  }

  await stopWithFallback(boss)
  boss = null
  started = false
}

async function stopWithFallback(instance: PgBoss): Promise<void> {
  try {
    await instance.stop({ graceful: true, timeout: 10_000 })
  } catch {
    await instance.stop()
  }
}

export async function sendJob<T extends object>(
  name: string,
  data: T,
  options?: { startAfter?: Date }
): Promise<void> {
  if (!boss || !started) {
    console.info(`[jobs] pg-boss not started; skip ${name}`)
    return
  }

  await boss.send(name, data, options ?? {})
}

function isConnectionRefused(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false
  }

  const code = "code" in error ? error.code : undefined
  const nestedCause = "cause" in error ? error.cause : undefined

  return code === "ECONNREFUSED" || isConnectionRefused(nestedCause)
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
