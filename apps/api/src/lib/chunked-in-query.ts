const DEFAULT_IN_FILTER_CHUNK_SIZE = 500

export async function findManyWithChunkedInFilter<TRecord>(options: {
  values: string[]
  chunkSize?: number
  query: (chunk: string[]) => Promise<TRecord[]>
}): Promise<TRecord[]> {
  const { values, query, chunkSize = DEFAULT_IN_FILTER_CHUNK_SIZE } = options

  if (values.length === 0) {
    return []
  }

  const records: TRecord[] = []

  for (let index = 0; index < values.length; index += chunkSize) {
    const chunk = values.slice(index, index + chunkSize)
    const batch = await query(chunk)

    for (const record of batch) {
      records.push(record)
    }
  }

  return records
}
