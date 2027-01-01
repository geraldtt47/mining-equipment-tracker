/**
 * Single import surface for live RAG eval → production wiring.
 * `run.ts` must not import `apps/api` except through this file.
 */
export {
  ragEvalEmbeddingModel,
  ragEvalPrisma,
  resolveRagEvalOrganizationId,
} from "../../../apps/api/src/lib/rag-eval-deps"
