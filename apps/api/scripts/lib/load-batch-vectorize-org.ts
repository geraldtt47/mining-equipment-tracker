import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

type BatchVectorizeOrg = (payload: { organizationId: string }) => Promise<void>

/**
 * Docker runner copies apps/api/dist + scripts, not src/. Local dev runs scripts
 * against TypeScript sources. Resolve the worker from whichever tree exists.
 */
export async function loadBatchVectorizeOrg(): Promise<BatchVectorizeOrg> {
  const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
  const apiRoot = path.resolve(scriptsDir, "../..")
  const distModulePath = path.resolve(apiRoot, "dist/workers/batch-vectorize-org.js")
  const srcModulePath = path.resolve(apiRoot, "src/workers/batch-vectorize-org.ts")
  const modulePath = existsSync(distModulePath) ? distModulePath : srcModulePath

  if (!existsSync(modulePath)) {
    throw new Error(
      `batch-vectorize-org module not found. Expected ${distModulePath} or ${srcModulePath}. Run "bun run build" in apps/api for --vectorize in production.`,
    )
  }

  const loadedModule = (await import(pathToFileURL(modulePath).href)) as {
    batchVectorizeOrg: BatchVectorizeOrg
  }

  return loadedModule.batchVectorizeOrg
}
