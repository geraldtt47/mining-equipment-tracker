import { Avatar, AvatarFallback, AvatarImage } from "@repo/ui/components/avatar"

import { useStorageObjectUrl } from "@/hooks/use-storage-object-url.ts"

type PresignedAvatarProps = {
  imageField?: string | null
  fallback: string
  className?: string
  fallbackClassName?: string
}

export function PresignedAvatar({
  imageField,
  fallback,
  className,
  fallbackClassName,
}: PresignedAvatarProps) {
  const presignedImageUrl = useStorageObjectUrl(imageField)

  return (
    <Avatar className={className}>
      {presignedImageUrl ? <AvatarImage alt="" src={presignedImageUrl} /> : null}
      <AvatarFallback className={fallbackClassName}>{fallback}</AvatarFallback>
    </Avatar>
  )
}
