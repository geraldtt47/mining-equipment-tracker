export type RagEmbeddingModel = {
  embedQuery: (text: string) => Promise<number[]>
}
