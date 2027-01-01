import { useId, useRef } from "react"
import { Camera, RotateCcw, X } from "lucide-react"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@repo/ui/components/attachment"
import { Spinner } from "@repo/ui/components/spinner"
import type { InspectionPhotoPhase } from "@repo/domain-inspections/schemas"

export type InspectionPhotoUploadState = {
  status: "uploading" | "done" | "error"
  componentId: string
  phase?: InspectionPhotoPhase
  previewUrl?: string
  fileName?: string
  errorMessage?: string
}

export type InspectionPhotoAttachmentItem = {
  id: string
  fileName?: string
}

type InspectionPhotoAttachmentsProps = {
  componentId: string
  phase: InspectionPhotoPhase
  label: string
  photos: InspectionPhotoAttachmentItem[]
  photoStates: Record<string, InspectionPhotoUploadState>
  onPhotoSelected: (
    componentId: string,
    file: File,
    phase: InspectionPhotoPhase
  ) => void
  onPhotoRemoved: (photoId: string) => void
  onRetryPhotoUpload?: (photoId: string) => void
  disabled?: boolean
}

function getPhotoState(
  photo: InspectionPhotoAttachmentItem,
  photoStates: Record<string, InspectionPhotoUploadState>
): InspectionPhotoUploadState {
  return (
    photoStates[photo.id] ?? {
      status: "done",
      fileName: photo.fileName,
    }
  )
}

function useCoarsePointerCapture(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false
  }

  return window.matchMedia("(pointer: coarse)").matches
}

export function InspectionPhotoAttachments({
  componentId,
  phase,
  label,
  photos,
  photoStates,
  onPhotoSelected,
  onPhotoRemoved,
  onRetryPhotoUpload,
  disabled = false,
}: InspectionPhotoAttachmentsProps) {
  const inputId = useId()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const useCameraCapture = useCoarsePointerCapture()

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      onPhotoSelected(componentId, file, phase)
    }
    event.target.value = ""
  }

  const addPhotoCard = !disabled ? (
    <Attachment
      className="min-w-24 shrink-0"
      orientation="vertical"
      size="sm"
      state="idle"
    >
      <AttachmentMedia variant="icon">
        <Camera />
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>Add photo</AttachmentTitle>
        <AttachmentDescription>Tap to capture</AttachmentDescription>
      </AttachmentContent>
      <input
        accept="image/*"
        {...(useCameraCapture ? { capture: "environment" as const } : {})}
        className="sr-only"
        id={inputId}
        onChange={handleFileChange}
        ref={fileInputRef}
        type="file"
      />
      <AttachmentTrigger
        aria-label={`Add ${label.toLowerCase()} inspection photo`}
        onClick={() => {
          fileInputRef.current?.click()
        }}
        type="button"
      />
    </Attachment>
  ) : null

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-semibold tracking-[0.12em] text-foreground uppercase">
        {label}
      </p>
      <AttachmentGroup>
        {addPhotoCard}
        {photos.map((photo) => {
          const uploadState = getPhotoState(photo, photoStates)
          const title =
            uploadState.fileName ?? photo.fileName ?? `${label} photo`

          if (uploadState.status === "uploading") {
            return (
              <Attachment
                key={photo.id}
                orientation="vertical"
                size="sm"
                state="uploading"
              >
                <AttachmentMedia>
                  <Spinner />
                </AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle>{title}</AttachmentTitle>
                  <AttachmentDescription>Uploading…</AttachmentDescription>
                </AttachmentContent>
              </Attachment>
            )
          }

          if (uploadState.status === "error") {
            return (
              <Attachment
                key={photo.id}
                orientation="vertical"
                size="sm"
                state="error"
              >
                <AttachmentMedia variant="icon">
                  <Camera />
                </AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle>{title}</AttachmentTitle>
                  <AttachmentDescription>
                    {uploadState.errorMessage ?? "Upload failed"}
                  </AttachmentDescription>
                </AttachmentContent>
                <AttachmentActions>
                  {onRetryPhotoUpload ? (
                    <AttachmentAction
                      aria-label={`Retry upload for ${title}`}
                      onClick={() => {
                        onRetryPhotoUpload(photo.id)
                      }}
                      type="button"
                    >
                      <RotateCcw />
                    </AttachmentAction>
                  ) : null}
                  <AttachmentAction
                    aria-label={`Remove ${title}`}
                    onClick={() => {
                      onPhotoRemoved(photo.id)
                    }}
                    type="button"
                  >
                    <X />
                  </AttachmentAction>
                </AttachmentActions>
              </Attachment>
            )
          }

          return (
            <Attachment
              key={photo.id}
              orientation="vertical"
              size="sm"
              state="done"
            >
              <AttachmentMedia variant="image">
                {uploadState.previewUrl ? (
                  <img alt={title} src={uploadState.previewUrl} />
                ) : (
                  <Camera />
                )}
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>{title}</AttachmentTitle>
                <AttachmentDescription>Uploaded</AttachmentDescription>
              </AttachmentContent>
              <AttachmentActions>
                <AttachmentAction
                  aria-label={`Remove ${title}`}
                  onClick={() => {
                    onPhotoRemoved(photo.id)
                  }}
                  type="button"
                >
                  <X />
                </AttachmentAction>
              </AttachmentActions>
            </Attachment>
          )
        })}
      </AttachmentGroup>
    </div>
  )
}
