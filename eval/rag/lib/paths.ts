import path from "node:path"
import { fileURLToPath } from "node:url"

const currentDir = path.dirname(fileURLToPath(import.meta.url))

export const EVAL_RAG_ROOT = path.resolve(currentDir, "..")
export const DEFAULT_DATASET_PATH = path.join(
  EVAL_RAG_ROOT,
  "datasets",
  "conmon-golden.json"
)
export const OUTPUT_DIR = path.join(EVAL_RAG_ROOT, "output")
export const RESULTS_JSON = path.join(OUTPUT_DIR, "results.json")
