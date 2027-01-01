import path from "node:path"
import { fileURLToPath } from "node:url"
import { buildMinioPublicUrl } from "../../src/lib/minio-public-url"

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..")

export function getRepoRoot(): string {
  return repoRoot
}

export function getPlaceholderImagesRoot(): string {
  return path.join(repoRoot, "placeholder-images")
}

export { buildMinioPublicUrl }

export function latestMondayOnOrBefore(referenceDate: Date): Date {
  const date = new Date(referenceDate)
  date.setHours(12, 0, 0, 0)
  const day = date.getDay()
  const daysFromMonday = day === 0 ? 6 : day - 1
  date.setDate(date.getDate() - daysFromMonday)
  return date
}

export function biweeklyMondays(count: number, latestMonday: Date): Date[] {
  const dates: Date[] = []
  let current = new Date(latestMonday)

  for (let index = 0; index < count; index++) {
    dates.unshift(new Date(current))
    current = new Date(current)
    current.setDate(current.getDate() - 14)
  }

  return dates
}

/** Deterministic pseudo-random score 1–5 biased toward adequate scores. */
export function seededScore(seed: number): number {
  const value = (seed * 9301 + 49297) % 233280
  const normalized = value / 233280

  if (normalized < 0.08) {
    return 1
  }
  if (normalized < 0.18) {
    return 2
  }
  if (normalized < 0.45) {
    return 3
  }
  if (normalized < 0.8) {
    return 4
  }

  return 5
}
