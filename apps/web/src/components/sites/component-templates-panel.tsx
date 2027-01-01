import { useState } from "react"
import { ArrowDown, ArrowUp } from "lucide-react"
import { toast } from "@/lib/toast.ts"

import { Button } from "@repo/ui/components/button"
import { Input } from "@repo/ui/components/input"
import {
  useCreateComponentMutation,
  useDeleteComponentMutation,
  useReorderComponentsMutation,
  useComponentsQuery,
} from "@repo/domain-hierarchy/api"
import { HeadlessApiError } from "@repo/shared/http"

type ComponentTemplatesPanelProps = {
  siteId: string
  canEdit: boolean
}

export function ComponentTemplatesPanel({
  siteId,
  canEdit,
}: ComponentTemplatesPanelProps) {
  const { data: components = [] } = useComponentsQuery(siteId)
  const createComponentMutation = useCreateComponentMutation(siteId)
  const deleteComponentMutation = useDeleteComponentMutation(siteId)
  const reorderMutation = useReorderComponentsMutation(siteId)
  const [newName, setNewName] = useState("")

  async function handleAdd() {
    try {
      await createComponentMutation.mutateAsync({ name: newName })
      setNewName("")
      toast.success("Component added.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not add component"
      toast.error(message)
    }
  }

  async function moveComponent(componentId: string, direction: -1 | 1) {
    const currentIndex = components.findIndex(
      (component) => component.id === componentId
    )
    const nextIndex = currentIndex + direction

    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= components.length) {
      return
    }

    const orderedIds = components.map((component) => component.id)
    const [movedId] = orderedIds.splice(currentIndex, 1)

    if (!movedId) {
      return
    }

    orderedIds.splice(nextIndex, 0, movedId)

    try {
      await reorderMutation.mutateAsync(orderedIds)
    } catch (error) {
      const message =
        error instanceof HeadlessApiError ? error.message : "Could not reorder"
      toast.error(message)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">Component Templates</h2>
      {canEdit ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            placeholder="Component Name"
            value={newName}
            onChange={(event) => {
              setNewName(event.target.value)
            }}
          />
          <Button
            disabled={
              createComponentMutation.isPending || newName.trim().length === 0
            }
            onClick={() => {
              void handleAdd()
            }}
          >
            Add
          </Button>
        </div>
      ) : null}
      <ul className="flex flex-col gap-2">
        {components.map((component, index) => (
          <li
            className="flex min-h-11 items-center justify-between gap-2 rounded-md border px-3 py-2 sm:min-h-0"
            key={component.id}
          >
            <span>{component.name}</span>
            {canEdit ? (
              <div className="flex gap-1">
                <Button
                  aria-label={`Move ${component.name} up`}
                  className="min-w-12"
                  disabled={index === 0}
                  onClick={() => {
                    void moveComponent(component.id, -1)
                  }}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <ArrowUp />
                </Button>
                <Button
                  aria-label={`Move ${component.name} down`}
                  className="min-w-12"
                  disabled={index === components.length - 1}
                  onClick={() => {
                    void moveComponent(component.id, 1)
                  }}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <ArrowDown />
                </Button>
                <Button
                  onClick={() => {
                    void deleteComponentMutation.mutateAsync(component.id)
                  }}
                  type="button"
                  variant="outline"
                >
                  Remove
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
