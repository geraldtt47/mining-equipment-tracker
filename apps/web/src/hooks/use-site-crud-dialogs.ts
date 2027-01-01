import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "@/lib/toast.ts"

import { setStoredSiteId } from "@/lib/selected-site.ts"
import {
  useArchiveSiteMutation,
  useCreateSiteMutation,
  useDeleteSiteMutation,
  useRestoreSiteMutation,
  useUpdateSiteMutation,
} from "@repo/domain-hierarchy/api"
import { HeadlessApiError } from "@repo/shared/http"

type SiteTarget = { id: string; name: string }

export function useSiteCrudDialogs(options?: { navigateOnCreate?: boolean }) {
  const navigate = useNavigate()
  const navigateOnCreate = options?.navigateOnCreate ?? true
  const createSiteMutation = useCreateSiteMutation()
  const updateSiteMutation = useUpdateSiteMutation()
  const archiveSiteMutation = useArchiveSiteMutation()
  const restoreSiteMutation = useRestoreSiteMutation()
  const deleteSiteMutation = useDeleteSiteMutation()

  const [isAddOpen, setIsAddOpen] = useState(false)
  const [siteName, setSiteName] = useState("")
  const [editSiteId, setEditSiteId] = useState<string | null>(null)
  const [editSiteName, setEditSiteName] = useState("")
  const [archiveTarget, setArchiveTarget] = useState<SiteTarget | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SiteTarget | null>(null)
  const [deleteConfirmName, setDeleteConfirmName] = useState("")

  function openAddDialog() {
    setSiteName("")
    setIsAddOpen(true)
  }

  function openEditDialog(site: SiteTarget) {
    setEditSiteId(site.id)
    setEditSiteName(site.name)
  }

  function openArchiveDialog(site: SiteTarget) {
    setArchiveTarget(site)
  }

  function openDeleteDialog(site: SiteTarget) {
    setDeleteTarget(site)
    setDeleteConfirmName("")
  }

  async function handleCreateSite() {
    try {
      const result = await createSiteMutation.mutateAsync({ name: siteName })
      setStoredSiteId(result.site.id)
      setIsAddOpen(false)
      setSiteName("")
      toast.success("Mining site created.")
      if (navigateOnCreate) {
        navigate(`/sites/${result.site.id}`)
      }
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not create site"
      toast.error(message)
    }
  }

  async function handleUpdateSite() {
    if (!editSiteId) {
      return
    }

    try {
      await updateSiteMutation.mutateAsync({
        siteId: editSiteId,
        values: { name: editSiteName },
      })
      setEditSiteId(null)
      setEditSiteName("")
      toast.success("Mining site updated.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not update site"
      toast.error(message)
    }
  }

  async function handleArchiveSite() {
    if (!archiveTarget) {
      return
    }

    try {
      await archiveSiteMutation.mutateAsync(archiveTarget.id)
      setArchiveTarget(null)
      toast.success("Mining site archived.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not archive site"
      toast.error(message)
    }
  }

  async function handleRestoreSite(siteId: string) {
    try {
      await restoreSiteMutation.mutateAsync(siteId)
      toast.success("Mining site restored.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not restore site"
      toast.error(message)
    }
  }

  async function handleDeleteSite() {
    if (!deleteTarget || deleteConfirmName !== deleteTarget.name) {
      return
    }

    try {
      await deleteSiteMutation.mutateAsync(deleteTarget.id)
      setDeleteTarget(null)
      setDeleteConfirmName("")
      toast.success("Mining site deleted permanently.")
    } catch (error) {
      const message =
        error instanceof HeadlessApiError
          ? error.message
          : "Could not delete site"
      toast.error(message)
    }
  }

  return {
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
    openAddDialog,
    openEditDialog,
    openArchiveDialog,
    openDeleteDialog,
    handleCreateSite,
    handleUpdateSite,
    handleArchiveSite,
    handleRestoreSite,
    handleDeleteSite,
  }
}
