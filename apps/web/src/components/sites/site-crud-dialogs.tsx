import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@repo/ui/components/alert-dialog"
import { Button } from "@repo/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog"
import { Field, FieldGroup, FieldLabel } from "@repo/ui/components/field"
import { Input } from "@repo/ui/components/input"
import type { useSiteCrudDialogs } from "@/hooks/use-site-crud-dialogs.ts"

type SiteCrudDialogsProps = ReturnType<typeof useSiteCrudDialogs>

export function SiteCrudDialogs({
  isAddOpen,
  setIsAddOpen,
  siteName,
  setSiteName,
  editSiteId,
  setEditSiteId,
  editSiteName,
  setEditSiteName,
  archiveTarget,
  setArchiveTarget,
  deleteTarget,
  setDeleteTarget,
  deleteConfirmName,
  setDeleteConfirmName,
  createSiteMutation,
  updateSiteMutation,
  handleCreateSite,
  handleUpdateSite,
  handleArchiveSite,
  handleDeleteSite,
}: SiteCrudDialogsProps) {
  return (
    <>
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Mining Site</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="new-site-name">Site Name</FieldLabel>
              <Input
                id="new-site-name"
                value={siteName}
                onChange={(event) => {
                  setSiteName(event.target.value)
                }}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button
              disabled={createSiteMutation.isPending || siteName.trim().length === 0}
              onClick={() => {
                void handleCreateSite()
              }}
            >
              Create Site
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editSiteId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditSiteId(null)
            setEditSiteName("")
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Mining Site</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-site-name">Site Name</FieldLabel>
              <Input
                id="edit-site-name"
                value={editSiteName}
                onChange={(event) => {
                  setEditSiteName(event.target.value)
                }}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button
              disabled={updateSiteMutation.isPending || editSiteName.trim().length === 0}
              onClick={() => {
                void handleUpdateSite()
              }}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setArchiveTarget(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Mining Site?</AlertDialogTitle>
            <AlertDialogDescription>
              {archiveTarget
                ? `"${archiveTarget.name}" will be hidden from managers and artisans. You can restore it later.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleArchiveSite()}>
              Archive Site
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null)
            setDeleteConfirmName("")
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Mining Site Permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes all sections, flotation cells, inspections, and photos for{" "}
              <strong>{deleteTarget?.name}</strong>. Type the site name to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            placeholder="Site Name"
            value={deleteConfirmName}
            onChange={(event) => setDeleteConfirmName(event.target.value)}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteConfirmName !== deleteTarget?.name}
              onClick={() => void handleDeleteSite()}
              variant="destructive"
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
