import { useQuery } from "@tanstack/react-query"
import { useMediaViewMutation } from "@repo/domain-inspections/api"
import { parseImageStorageKey } from "@repo/domain-inspections/services"

/**
 * Resolves a user.image / cell.imageUrl field (storage key or legacy URL) to a presigned view URL.
 */
export function useStorageObjectUrl(
  imageField: string | null | undefined
): string | null {
  const { mutateAsync: requestMediaView } = useMediaViewMutation()
  const storageKey = parseImageStorageKey(imageField)

  const { data } = useQuery({
    queryKey: ["storage-object-url", storageKey],
    enabled: Boolean(storageKey),
    queryFn: async () => requestMediaView(storageKey!),
    staleTime: 5 * 60 * 1000,
  })

  return data?.viewUrl ?? null
}
