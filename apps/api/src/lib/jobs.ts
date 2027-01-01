import { sendJob } from "./pg-boss"
import {
  BATCH_VECTORIZE_ORG_JOB,
  GENERATE_EMBEDDING_JOB,
  PROCESS_INSPECTION_IMAGE_JOB,
  SEND_MANAGER_ALERT_JOB,
} from "./job-names"

export {
  BATCH_VECTORIZE_ORG_JOB,
  GENERATE_EMBEDDING_JOB,
  PROCESS_INSPECTION_IMAGE_JOB,
  SEND_MANAGER_ALERT_JOB,
}

export async function enqueueSendManagerAlert(input: {
  inspectionId?: string
  breakdownReportId?: string
}): Promise<void> {
  await sendJob(SEND_MANAGER_ALERT_JOB, input)
}

export async function enqueueProcessInspectionImage(input: {
  photoId: string
}): Promise<void> {
  await sendJob(PROCESS_INSPECTION_IMAGE_JOB, input)
}

export async function enqueueGenerateEmbedding(input: {
  inspectionId: string
}): Promise<void> {
  await sendJob(GENERATE_EMBEDDING_JOB, input)
}

export async function enqueueBatchVectorizeOrg(
  input: {
    organizationId: string
  },
  options?: { startAfter?: Date }
): Promise<void> {
  await sendJob(BATCH_VECTORIZE_ORG_JOB, input, options)
}
