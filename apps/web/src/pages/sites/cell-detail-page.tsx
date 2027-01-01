import { useEffect, useMemo, useRef, useState } from "react"
import { BarChart3 } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"
import { toast } from "@/lib/toast.ts"

import { PresignedAvatar } from "@/components/presigned-avatar.tsx"
import { Button } from "@repo/ui/components/button"
import { Input } from "@repo/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select"
import {
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@repo/ui/components/breadcrumb"
import { PageBackBreadcrumbs } from "@/components/layout/page-back-breadcrumbs.tsx"
import { LinkButton } from "@/components/link-button.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table"

import { InspectionSheet } from "@/components/inspection/inspection-sheet.tsx"
import { InspectionEvidenceClearDialog } from "@/components/inspection/inspection-evidence-clear-dialog.tsx"
import type { InspectionPhotoUploadState } from "@/components/inspection/inspection-photo-attachments.tsx"
import { BreakdownDialog } from "@/components/inspection/breakdown-dialog.tsx"
import { useSiteAnalytics } from "@/lib/analytics/use-site-analytics.ts"
import {
  resolveLocalHierarchyContext,
  useLocalCellQuery,
  useLocalComponentsQuery,
} from "@/hooks/use-local-hierarchy.ts"
import { useInspectionDraftSyncProgress } from "@/hooks/use-inspection-draft-sync-progress.ts"
import {
  filterCellInspections,
  type InspectionStatusFilter,
} from "@/lib/inspections/filter-cell-inspections.ts"
import { authClient } from "@/lib/auth-client.ts"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import { usePowerSyncDb } from "@/lib/powersync/powersync-context"
import { compressImageToWebp } from "@/lib/powersync/compress-image"
import { getPhotoSaveErrorMessage } from "@/lib/powersync/photo-errors"
import { apiRequest } from "@repo/shared/http"
import {
  deleteLocalPhoto,
  getLocalPhoto,
  putLocalPhoto,
} from "@/lib/powersync/photo-store"
import { uploadLocalPhotoToMinio } from "@/lib/powersync/upload-photo"
import { useInspectionDraftAutosync } from "@/lib/powersync/use-inspection-draft-autosync"
import { flushPendingPhotoUploads } from "@/lib/powersync/photo-sync"
import { flushPendingCrudQueue } from "@/lib/powersync/sync-drain"
import {
  confirmDraftScoresOnServer,
  countPendingCrudForInspection,
  DiscardDraftInspectionError,
  deleteInspectionPhoto,
  discardDraftInspection,
  ensureDraftInspectionItems,
  ensureLocalInspectionFromServer,
  incomingSheetDropsComponentCoverage,
  getInspectionById,
  getInspectionItems,
  getInspectionPhotos,
  keepVisibleScores,
  listInspectionsForCell,
  listMyServerInspections,
  markInspectionSubmitted,
  openOrCreateDraft,
  readStoredScore,
  restoreMissingInspectionItems,
  revertSubmittedInspectionToDraft,
  updateItemNotes,
  updateItemScore,
  upsertPhotoRow,
  writeVisibleInspectionScores,
  type InspectionItemRow,
  type InspectionPhotoRow,
  type InspectionRow,
  type ServerInspectionSnapshot,
} from "@/lib/powersync/inspection-repo"
import { resolveOrganizationIdForSiteContext } from "@/lib/powersync/hierarchy-repo"
import {
  isSiteNotFoundError,
  useCellQuery,
  useComponentsQuery,
  useSiteQuery,
} from "@repo/domain-hierarchy/api"
import { Alert, AlertDescription, AlertTitle } from "@repo/ui/components/alert"
import { clearStoredSiteId, getStoredSiteId } from "@/lib/selected-site.ts"
import type { ComponentTemplateDto } from "@repo/domain-hierarchy/schemas"
import { useCreateBreakdownMutation } from "@repo/domain-inspections/api"
import type { InspectionPhotoPhase } from "@repo/domain-inspections/schemas"
import {
  getInspectionSectionLock,
  getMissingRequiredPhotoPhase,
  shouldClearInspectionEvidence,
  validateInspectionSubmission,
} from "@repo/domain-inspections/services"
import {
  useInspectionEvidenceSettingsQuery,
  useUsersQuery,
} from "@repo/domain-users/api"
import {
  canCaptureInspection,
  canFileBreakdown,
  parseAppRole,
} from "@repo/domain-users/services"
import { DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS } from "@repo/shared/schemas/inspection-evidence"

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase()
  }

  return name.slice(0, 2).toUpperCase()
}

function InspectionArtisanCell({
  artisanId,
  currentUserId,
  currentUserName,
  currentUserImage,
  usersById,
}: {
  artisanId: string
  currentUserId: string
  currentUserName: string | undefined
  currentUserImage: string | null | undefined
  usersById: Map<string, { name: string; image?: string | null }>
}) {
  if (!artisanId) {
    return <span className="text-sm text-muted-foreground">Unassigned</span>
  }

  const isCurrentUser = artisanId === currentUserId
  const orgUser = usersById.get(artisanId)
  const name = isCurrentUser ? (currentUserName ?? "You") : orgUser?.name
  const image = isCurrentUser ? currentUserImage : orgUser?.image

  if (!name) {
    return <span className="text-sm text-muted-foreground">Unassigned</span>
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <PresignedAvatar
        className="size-7 shrink-0"
        fallback={getInitials(name)}
        fallbackClassName="text-xs font-medium"
        imageField={image}
      />
      <span className="truncate text-sm">{isCurrentUser ? "You" : name}</span>
    </div>
  )
}

export function CellDetailPage() {
  const navigate = useNavigate()
  const { siteId, cellId } = useParams()
  const { data: session } = authClient.useSession()
  const appRole = parseAppRole(getSessionAppRole(session?.user))
  const userId = session?.user?.id ?? ""
  const showOthers = appRole === "ADMIN" || appRole === "MANAGER"
  const powerSync = usePowerSyncDb()
  const { scheduleSync: scheduleDraftSync, syncNow: syncDraftNow } =
    useInspectionDraftAutosync(powerSync)
  const cellQuery = useCellQuery(cellId)
  const { data: httpCell } = cellQuery
  const { data: localCell } = useLocalCellQuery(cellId)
  const siteQuery = useSiteQuery(siteId)
  const siteMissingOnServer =
    siteQuery.isError && isSiteNotFoundError(siteQuery.error)
  const cellMissingOnServer =
    cellQuery.isError && isSiteNotFoundError(cellQuery.error)
  const hierarchyOrphanedOnServer =
    typeof navigator !== "undefined" &&
    navigator.onLine &&
    (siteMissingOnServer || cellMissingOnServer)
  const httpSiteId = siteMissingOnServer ? undefined : siteId
  const { data: httpSite } = siteQuery
  const cell = localCell ?? httpCell
  const { data: httpComponents = [] } = useComponentsQuery(httpSiteId)
  const { data: localComponents = [] } = useLocalComponentsQuery(siteId)
  const components = useMemo(() => {
    const templatesById = new Map<string, ComponentTemplateDto>()

    for (const template of httpComponents) {
      templatesById.set(template.id, template)
    }

    for (const template of localComponents) {
      templatesById.set(template.id, template)
    }

    return [...templatesById.values()].sort(
      (left, right) => left.sortOrder - right.sortOrder
    )
  }, [httpComponents, localComponents])
  const componentTemplateKey = useMemo(
    () => components.map((component) => component.id).join(","),
    [components]
  )
  const { data: users = [] } = useUsersQuery({
    enabled: showOthers,
    status: "all",
  })
  const { data: evidenceSettings = DEFAULT_INSPECTION_EVIDENCE_REQUIREMENTS } =
    useInspectionEvidenceSettingsQuery()
  const createBreakdown = useCreateBreakdownMutation()

  const [inspections, setInspections] = useState<InspectionRow[]>([])
  const [serverDrafts, setServerDrafts] = useState<InspectionRow[]>([])
  const [draftSavedLabel, setDraftSavedLabel] = useState<string | null>(null)
  const serverSnapshotRef = useRef<ServerInspectionSnapshot | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [breakdownOpen, setBreakdownOpen] = useState(false)
  const [activeInspectionId, setActiveInspectionId] = useState<string | null>(
    null
  )
  const [items, setItems] = useState<InspectionItemRow[]>([])
  const [photos, setPhotos] = useState<InspectionPhotoRow[]>([])
  const [isBusy, setIsBusy] = useState(false)
  const [showValidation, setShowValidation] = useState(false)
  const [photoUploadState, setPhotoUploadState] = useState<
    Record<string, InspectionPhotoUploadState>
  >({})
  const previewUrlsRef = useRef<Set<string>>(new Set())
  const activeSheetRefreshGenerationRef = useRef(0)
  const ensuredDraftItemRowsKeyRef = useRef<string | null>(null)
  const activeInspectionIdRef = useRef<string | null>(null)
  const itemsRef = useRef(items)
  const componentsRef = useRef(components)
  const repairInFlightRef = useRef(false)
  const repairAttemptsRef = useRef(0)
  const refreshActiveSheetRef = useRef<(inspectionId: string) => Promise<void>>(
    async () => {}
  )
  itemsRef.current = items
  componentsRef.current = components
  const [sheetItemsHydrated, setSheetItemsHydrated] = useState(false)
  const [evidenceClearDialogOpen, setEvidenceClearDialogOpen] = useState(false)
  const [pendingScoreChange, setPendingScoreChange] = useState<{
    itemId: string
    newScore: number
    componentId: string
  } | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] =
    useState<InspectionStatusFilter>("ALL")
  const [artisanFilter, setArtisanFilter] = useState("ALL")
  const { inspections: analyticsInspections, site } = useSiteAnalytics()

  const canCapture = canCaptureInspection(appRole)

  const inspectionsBlockedReason = useMemo(() => {
    if (hierarchyOrphanedOnServer) {
      return "This cell or site is not on the server. Open Assignments (or Mining sites) and choose a current site after re-seed."
    }

    if (components.length === 0) {
      return "Component templates are not available for this site yet."
    }

    return null
  }, [components.length, hierarchyOrphanedOnServer])

  useEffect(() => {
    activeInspectionIdRef.current = activeInspectionId
  }, [activeInspectionId])

  useEffect(() => {
    if (!siteMissingOnServer || !siteId) {
      return
    }

    if (getStoredSiteId() === siteId) {
      clearStoredSiteId()
    }
  }, [siteId, siteMissingOnServer])

  useEffect(() => {
    if (!siteMissingOnServer || !powerSync || !cellId || !siteId) {
      return
    }

    let cancelled = false

    void (async () => {
      const hierarchyContext = await resolveLocalHierarchyContext({
        powerSync,
        cellId,
      })

      const resolvedSiteId = hierarchyContext.site?.id
      if (cancelled || !resolvedSiteId || resolvedSiteId === siteId) {
        return
      }

      try {
        await apiRequest<{ site: { id: string } }>(
          `/api/sites/${resolvedSiteId}`
        )
        navigate(`/sites/${resolvedSiteId}/cells/${cellId}`, { replace: true })
      } catch {
        // Local hierarchy points at another site that is also missing on the server.
      }
    })()

    return () => {
      cancelled = true
    }
  }, [cellId, navigate, powerSync, siteId, siteMissingOnServer])

  useEffect(() => {
    if (!hierarchyOrphanedOnServer || !sheetOpen) {
      return
    }

    setSheetOpen(false)
    setActiveInspectionId(null)
    activeInspectionIdRef.current = null
  }, [hierarchyOrphanedOnServer, sheetOpen])

  function markDraftItemRowsEnsured(inspectionId: string) {
    if (componentTemplateKey.length === 0) {
      return
    }

    ensuredDraftItemRowsKeyRef.current = `${inspectionId}:${componentTemplateKey}`
  }

  const usersById = useMemo(
    () => new Map(users.map((user) => [user.id, user])),
    [users]
  )

  const submittedInspectionRows = useMemo(() => {
    if (!cellId || !showOthers) {
      return []
    }

    return analyticsInspections
      .filter((inspection) => inspection.cellId === cellId)
      .map((inspection): InspectionRow => ({
        id: inspection.id,
        cell_id: inspection.cellId,
        artisan_id: inspection.artisanId,
        inspection_date: inspection.inspectionDate,
        status: inspection.status,
        organization_id: site?.organizationId ?? "",
        created_at: inspection.inspectionDate,
        updated_at: inspection.inspectionDate,
      }))
  }, [analyticsInspections, cellId, showOthers, site?.organizationId])

  const visibleInspections = useMemo(() => {
    const draftsById = new Map<string, InspectionRow>()
    for (const draft of serverDrafts) {
      if (draft.cell_id === cellId && draft.status === "DRAFT") {
        draftsById.set(draft.id, draft)
      }
    }
    for (const inspection of inspections) {
      if (inspection.status === "DRAFT") {
        draftsById.set(inspection.id, inspection)
      }
    }
    const draftRows = [...draftsById.values()]

    const rows = showOthers
      ? [...submittedInspectionRows, ...draftRows]
      : [
          ...inspections.filter((inspection) => inspection.status !== "DRAFT"),
          ...draftRows,
        ]

    return rows.sort(
      (left, right) =>
        new Date(right.updated_at || right.inspection_date).getTime() -
        new Date(left.updated_at || left.inspection_date).getTime()
    )
  }, [cellId, inspections, serverDrafts, showOthers, submittedInspectionRows])

  const resolveArtisanName = useMemo(() => {
    return (artisanId: string) => {
      if (!artisanId) {
        return "Unassigned"
      }

      if (artisanId === userId) {
        return "You"
      }

      return usersById.get(artisanId)?.name
    }
  }, [userId, usersById])

  const artisanFilterOptions = useMemo(() => {
    const artisanIds = [
      ...new Set(visibleInspections.map((inspection) => inspection.artisan_id)),
    ]
      .filter(Boolean)
      .sort((left, right) => {
        const leftName = resolveArtisanName(left) ?? "Unassigned"
        const rightName = resolveArtisanName(right) ?? "Unassigned"
        return leftName.localeCompare(rightName)
      })

    return artisanIds.map((artisanId) => ({
      value: artisanId,
      label: resolveArtisanName(artisanId) ?? "Unassigned",
    }))
  }, [resolveArtisanName, visibleInspections])

  const filteredInspections = useMemo(() => {
    return filterCellInspections(
      visibleInspections,
      { searchTerm, statusFilter, artisanFilter },
      resolveArtisanName
    )
  }, [
    artisanFilter,
    resolveArtisanName,
    searchTerm,
    statusFilter,
    visibleInspections,
  ])

  function canViewInspectionScores(inspection: InspectionRow): boolean {
    if (inspection.status !== "SUBMITTED") {
      return false
    }

    if (showOthers) {
      return true
    }

    return inspection.artisan_id === userId
  }

  async function refreshInspections() {
    if (!powerSync || !cellId || !userId) {
      return
    }
    let rows = await listInspectionsForCell({
      database: powerSync,
      cellId,
      artisanId: userId,
      includeOthersSubmitted: showOthers,
    })

    const pinnedInspectionId = activeInspectionIdRef.current
    if (
      pinnedInspectionId &&
      !rows.some((row) => row.id === pinnedInspectionId)
    ) {
      const pinnedRow = await getInspectionById(powerSync, pinnedInspectionId)
      if (pinnedRow) {
        rows = [pinnedRow, ...rows]
      }
    }

    setInspections(rows)
  }

  async function hydratePhotoPreviews(photoRows: InspectionPhotoRow[]) {
    for (const photo of photoRows) {
      const localBlob = await getLocalPhoto(photo.id)
      if (!localBlob) {
        continue
      }

      setPhotoUploadState((currentState) => {
        if (currentState[photo.id]?.previewUrl) {
          return currentState
        }

        const previewUrl = URL.createObjectURL(localBlob)
        previewUrlsRef.current.add(previewUrl)

        return {
          ...currentState,
          [photo.id]: {
            status:
              photo.storage_key.length > 0
                ? "done"
                : (currentState[photo.id]?.status ?? "done"),
            componentId:
              currentState[photo.id]?.componentId ?? photo.component_id,
            phase: currentState[photo.id]?.phase ?? photo.phase ?? "BEFORE",
            previewUrl,
            fileName:
              currentState[photo.id]?.fileName ??
              photo.storage_key.split("/").pop() ??
              "Inspection photo",
            errorMessage: currentState[photo.id]?.errorMessage,
          },
        }
      })
    }
  }

  async function refreshActiveSheet(inspectionId: string) {
    if (!powerSync) {
      return
    }

    const refreshGeneration = activeSheetRefreshGenerationRef.current + 1
    activeSheetRefreshGenerationRef.current = refreshGeneration

    const [nextItems, nextPhotos] = await Promise.all([
      getInspectionItems(powerSync, inspectionId),
      getInspectionPhotos(powerSync, inspectionId),
    ])

    if (activeSheetRefreshGenerationRef.current !== refreshGeneration) {
      return
    }

    if (activeInspectionIdRef.current !== inspectionId) {
      return
    }

    const currentItems = itemsRef.current
    const requiredComponentIds = componentsRef.current.map(
      (component) => component.id
    )
    const nextReadDropsCoverage = incomingSheetDropsComponentCoverage({
      currentComponentIds: currentItems.map((item) => item.component_id),
      nextComponentIds: nextItems.map((item) => item.component_id),
      requiredComponentIds,
    })
    const nextReadIsEmpty =
      nextItems.length === 0 &&
      requiredComponentIds.length > 0 &&
      currentItems.length === 0

    // Keep the score buttons on screen when SQLite briefly returns a short
    // snapshot. The skeleton is tied to missing rows, and this read used to
    // stick the sheet on "Preparing score sheet" after the first score tap.
    if (nextReadDropsCoverage || nextReadIsEmpty) {
      setSheetItemsHydrated(true)
      void repairSheetItems(inspectionId)
      return
    }

    repairAttemptsRef.current = 0
    const serverItems =
      serverSnapshotRef.current?.items.filter(
        (item) => item.inspection_id === inspectionId
      ) ?? []
    const visibleItems = keepVisibleScores({
      currentItems,
      nextItems,
      serverItems,
    })
    itemsRef.current = visibleItems
    setItems(visibleItems)
    const loadedScoreChanged = visibleItems.some((item) => {
      const loadedItem = nextItems.find(
        (candidate) => candidate.component_id === item.component_id
      )
      return (
        item.score !== readStoredScore(loadedItem?.score) ||
        (item.damage_notes ?? null) !== (loadedItem?.damage_notes ?? null)
      )
    })
    if (loadedScoreChanged) {
      await writeVisibleInspectionScores(powerSync, inspectionId, visibleItems)
    }
    setPhotos(nextPhotos)
    setSheetItemsHydrated(true)
    await hydratePhotoPreviews(nextPhotos)
  }

  async function repairSheetItems(inspectionId: string): Promise<void> {
    if (!powerSync || repairInFlightRef.current) {
      return
    }

    if (repairAttemptsRef.current >= 2) {
      return
    }

    repairAttemptsRef.current += 1
    repairInFlightRef.current = true

    try {
      await restoreMissingInspectionItems(
        powerSync,
        inspectionId,
        componentsRef.current,
        itemsRef.current
      )
      await refreshActiveSheet(inspectionId)
    } catch (error) {
      console.warn("Failed to restore inspection score rows", error)
    } finally {
      repairInFlightRef.current = false
    }
  }

  refreshActiveSheetRef.current = refreshActiveSheet

  useEffect(() => {
    const previewUrls = previewUrlsRef.current
    return () => {
      for (const previewUrl of previewUrls) {
        URL.revokeObjectURL(previewUrl)
      }
      previewUrls.clear()
    }
  }, [])

  useEffect(() => {
    if (!powerSync || !cellId || !userId) {
      return
    }

    let cancelled = false
    const loadInspections = () => {
      void listInspectionsForCell({
        database: powerSync,
        cellId,
        artisanId: userId,
        includeOthersSubmitted: showOthers,
      }).then(async (rows) => {
        if (cancelled) {
          return
        }

        let nextRows = rows
        if (
          sheetOpen &&
          activeInspectionId &&
          !nextRows.some((row) => row.id === activeInspectionId)
        ) {
          const pinnedRow = await getInspectionById(
            powerSync,
            activeInspectionId
          )
          if (pinnedRow) {
            nextRows = [pinnedRow, ...nextRows]
          }
        }

        setInspections(nextRows)
      })
    }

    const intervalId = window.setInterval(loadInspections, 4000)
    const timeoutId = window.setTimeout(loadInspections, 0)
    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [activeInspectionId, cellId, powerSync, sheetOpen, showOthers, userId])

  useEffect(() => {
    if (!cellId || !userId) {
      return
    }

    let cancelled = false
    const loadServerDrafts = () => {
      void listMyServerInspections()
        .then((snapshot) => {
          if (cancelled) {
            return
          }

          serverSnapshotRef.current = snapshot
          const organizationId =
            site?.organizationId ?? httpSite?.organizationId ?? ""
          setServerDrafts(
            snapshot.inspections
              .filter(
                (inspection) =>
                  inspection.cell_id === cellId && inspection.status === "DRAFT"
              )
              .map((inspection) => ({
                ...inspection,
                organization_id: organizationId,
              }))
          )
        })
        .catch(() => {
          // The cell list still shows local drafts while the API is unreachable.
        })
    }

    const intervalId = window.setInterval(loadServerDrafts, 4000)
    const timeoutId = window.setTimeout(loadServerDrafts, 0)
    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [cellId, httpSite?.organizationId, site?.organizationId, userId])

  useEffect(() => {
    if (!powerSync || !activeInspectionId || !sheetOpen) {
      return
    }

    void getInspectionById(powerSync, activeInspectionId).then((inspection) => {
      if (!inspection) {
        return
      }

      setInspections((currentInspections) => {
        if (currentInspections.some((row) => row.id === inspection.id)) {
          return currentInspections
        }

        return [inspection, ...currentInspections]
      })
    })
  }, [activeInspectionId, powerSync, sheetOpen])

  const hasMissingComponentRows = useMemo(() => {
    if (!sheetItemsHydrated) {
      return false
    }

    if (components.length === 0) {
      return false
    }

    if (items.length === 0) {
      return true
    }

    return components.some(
      (component) => !items.some((item) => item.component_id === component.id)
    )
  }, [components, items, sheetItemsHydrated])

  const localSheetReady =
    sheetItemsHydrated && !hasMissingComponentRows && components.length > 0
  // Skeleton only for the first load. Missing rows keep the sheet visible so
  // a short local read cannot trap the user on the preparing state.
  const sheetContentReady = sheetItemsHydrated && components.length > 0

  const draftSyncProgress = useInspectionDraftSyncProgress({
    database: powerSync,
    inspectionId: activeInspectionId,
    enabled: sheetOpen && !hierarchyOrphanedOnServer,
    localSheetReady,
    photoUploadState,
  })

  useEffect(() => {
    if (
      !powerSync ||
      !sheetOpen ||
      !activeInspectionId ||
      componentTemplateKey.length === 0
    ) {
      return
    }

    const ensureKey = `${activeInspectionId}:${componentTemplateKey}`
    if (ensuredDraftItemRowsKeyRef.current === ensureKey) {
      return
    }

    let cancelled = false

    void (async () => {
      await ensureDraftInspectionItems(
        powerSync,
        activeInspectionId,
        components
      )
      if (cancelled) {
        return
      }

      await refreshActiveSheet(activeInspectionId)
      ensuredDraftItemRowsKeyRef.current = ensureKey
    })()

    return () => {
      cancelled = true
    }
  }, [
    activeInspectionId,
    componentTemplateKey,
    components,
    powerSync,
    sheetOpen,
  ])

  useEffect(() => {
    repairAttemptsRef.current = 0
  }, [activeInspectionId])

  useEffect(() => {
    if (!powerSync || !sheetOpen || !activeInspectionId) {
      return
    }

    const inspectionId = activeInspectionId
    return powerSync.onChange(
      {
        onChange: () => {
          void refreshActiveSheetRef.current(inspectionId)
        },
      },
      { tables: ["inspection_items"], throttleMs: 200 }
    )
  }, [activeInspectionId, powerSync, sheetOpen])

  useEffect(() => {
    if (
      !sheetOpen ||
      !activeInspectionId ||
      !sheetItemsHydrated ||
      !hasMissingComponentRows
    ) {
      return
    }

    void repairSheetItems(activeInspectionId)
  }, [
    activeInspectionId,
    hasMissingComponentRows,
    sheetItemsHydrated,
    sheetOpen,
  ])

  async function repairInspectionComponentRows(): Promise<void> {
    if (!powerSync || !activeInspectionId || components.length === 0) {
      return
    }

    await ensureDraftInspectionItems(powerSync, activeInspectionId, components)
    repairAttemptsRef.current = 0
    await refreshActiveSheet(activeInspectionId)
    markDraftItemRowsEnsured(activeInspectionId)
  }

  const submissionIssues = useMemo(() => {
    const localPhotoIds = new Set(
      Object.keys(photoUploadState).filter(
        (photoId) => photoUploadState[photoId]?.status !== "error"
      )
    )

    return validateInspectionSubmission({
      requiredComponentIds: components.map(
        (component: ComponentTemplateDto) => component.id
      ),
      items: items.map((item) => ({
        componentId: item.component_id,
        score: item.score,
        damageNotes: item.damage_notes,
      })),
      photos: photos.map((photo) => ({
        componentId: photo.component_id,
        phase: photo.phase ?? "BEFORE",
        storageKey: photo.storage_key,
        hasLocalPhoto:
          photo.storage_key.length === 0 && localPhotoIds.has(photo.id),
      })),
      evidenceRequirements: evidenceSettings,
    })
  }, [components, evidenceSettings, items, photos, photoUploadState])

  const canSubmitInspection =
    submissionIssues.length === 0 &&
    Boolean(activeInspectionId) &&
    draftSyncProgress.readyForSubmit

  const lockedComponentId = useMemo(() => {
    const mergedPhotos = [
      ...photos.map((photo) => ({
        componentId: photo.component_id,
        phase: photo.phase ?? "BEFORE",
        storageKey: photo.storage_key,
      })),
      ...Object.entries(photoUploadState)
        .filter(([, state]) => state.status !== "error")
        .filter(([photoId]) => !photos.some((photo) => photo.id === photoId))
        .map(([, state]) => ({
          componentId: state.componentId,
          phase: state.phase ?? "BEFORE",
          storageKey: "",
        })),
    ]

    return getInspectionSectionLock({
      requiredComponentIds: components.map(
        (component: ComponentTemplateDto) => component.id
      ),
      items: items.map((item) => ({
        componentId: item.component_id,
        score: item.score,
        damageNotes: item.damage_notes,
      })),
      photos: mergedPhotos,
      evidenceRequirements: evidenceSettings,
    })
  }, [components, evidenceSettings, items, photos, photoUploadState])

  const lockedMissingPhase = useMemo(() => {
    if (!lockedComponentId) {
      return null
    }

    const mergedPhotos = [
      ...photos.map((photo) => ({
        componentId: photo.component_id,
        phase: photo.phase ?? "BEFORE",
        storageKey: photo.storage_key,
      })),
      ...Object.entries(photoUploadState)
        .filter(([, state]) => state.status !== "error")
        .filter(([photoId]) => !photos.some((photo) => photo.id === photoId))
        .map(([, state]) => ({
          componentId: state.componentId,
          phase: state.phase ?? "BEFORE",
          storageKey: "",
        })),
    ]

    return getMissingRequiredPhotoPhase({
      photos: mergedPhotos,
      componentId: lockedComponentId,
      evidenceRequirements: evidenceSettings,
    })
  }, [evidenceSettings, lockedComponentId, photos, photoUploadState])

  const sheetPhotos = useMemo(() => {
    const pendingRows = Object.entries(photoUploadState)
      .filter(([photoId]) => !photos.some((photo) => photo.id === photoId))
      .map(([photoId, state]) => ({
        id: photoId,
        inspection_id: activeInspectionId ?? "",
        component_id: state.componentId,
        phase: state.phase ?? "BEFORE",
        storage_key: "",
        thumbnail_key: null,
      }))

    return [...photos, ...pendingRows]
  }, [activeInspectionId, photos, photoUploadState])

  async function uploadPhotoForRow(input: {
    photoId: string
    componentId: string
    phase: InspectionPhotoPhase
    inspectionId: string
    previewUrl: string
    fileName: string
    compressedBlob: Blob
  }): Promise<void> {
    if (!powerSync) {
      return
    }

    await putLocalPhoto(input.photoId, input.compressedBlob)

    let storageKey = ""
    let uploadErrorMessage: string | undefined
    if (navigator.onLine) {
      try {
        storageKey =
          (await uploadLocalPhotoToMinio({
            photoId: input.photoId,
            inspectionId: input.inspectionId,
            componentId: input.componentId,
            database: powerSync,
          })) ?? ""
      } catch (error) {
        uploadErrorMessage = getPhotoSaveErrorMessage(error)
        storageKey = ""
      }
    }

    await upsertPhotoRow({
      database: powerSync,
      photoId: input.photoId,
      inspectionId: input.inspectionId,
      componentId: input.componentId,
      phase: input.phase,
      storageKey,
    })

    setPhotoUploadState((currentState) => ({
      ...currentState,
      [input.photoId]: {
        status: storageKey ? "done" : navigator.onLine ? "error" : "done",
        componentId: input.componentId,
        phase: input.phase,
        previewUrl: input.previewUrl,
        fileName: input.fileName,
        errorMessage:
          !storageKey && navigator.onLine
            ? (uploadErrorMessage ?? "Upload failed")
            : undefined,
      },
    }))

    if (!storageKey && navigator.onLine && uploadErrorMessage) {
      toast.error(uploadErrorMessage)
    }

    if (!storageKey && !navigator.onLine) {
      toast.message("Photo saved locally. Submit when you are back online.")
    }
  }

  async function handlePhotoSelected(
    componentId: string,
    file: File,
    phase: InspectionPhotoPhase
  ) {
    if (!powerSync || !activeInspectionId) {
      return
    }

    const photoId = crypto.randomUUID()
    const previewUrl = URL.createObjectURL(file)
    previewUrlsRef.current.add(previewUrl)

    setPhotoUploadState((currentState) => ({
      ...currentState,
      [photoId]: {
        status: "uploading",
        componentId,
        phase,
        previewUrl,
        fileName: file.name,
      },
    }))

    try {
      const compressedBlob = await compressImageToWebp(file)
      await uploadPhotoForRow({
        photoId,
        componentId,
        phase,
        inspectionId: activeInspectionId,
        previewUrl,
        fileName: file.name,
        compressedBlob,
      })
      await refreshActiveSheet(activeInspectionId)
      scheduleDraftSync(activeInspectionId)
    } catch (error) {
      console.error("Photo save failed", error)
      const errorMessage = getPhotoSaveErrorMessage(error)
      setPhotoUploadState((currentState) => ({
        ...currentState,
        [photoId]: {
          status: "error",
          componentId,
          phase,
          previewUrl,
          fileName: file.name,
          errorMessage,
        },
      }))
      toast.error(errorMessage)
    }
  }

  async function handleRetryPhotoUpload(photoId: string) {
    if (!powerSync || !activeInspectionId) {
      return
    }

    const photo = photos.find((candidate) => candidate.id === photoId)
    if (!photo) {
      return
    }

    const currentState = photoUploadState[photoId]
    const photoPhase = photo.phase ?? currentState?.phase ?? "BEFORE"
    setPhotoUploadState((state) => ({
      ...state,
      [photoId]: {
        status: "uploading",
        componentId: photo.component_id,
        phase: photoPhase,
        previewUrl: currentState?.previewUrl,
        fileName: currentState?.fileName ?? "Inspection photo",
      },
    }))

    try {
      const storageKey =
        (await uploadLocalPhotoToMinio({
          photoId,
          inspectionId: activeInspectionId,
          componentId: photo.component_id,
          database: powerSync,
        })) ?? ""

      if (!storageKey) {
        throw new Error("Upload failed")
      }

      await upsertPhotoRow({
        database: powerSync,
        photoId,
        inspectionId: activeInspectionId,
        componentId: photo.component_id,
        phase: photoPhase,
        storageKey,
      })

      setPhotoUploadState((state) => ({
        ...state,
        [photoId]: {
          status: "done",
          componentId: photo.component_id,
          phase: photoPhase,
          previewUrl: currentState?.previewUrl,
          fileName: currentState?.fileName ?? "Inspection photo",
        },
      }))
      await refreshActiveSheet(activeInspectionId)
      scheduleDraftSync(activeInspectionId)
    } catch (error) {
      const errorMessage = getPhotoSaveErrorMessage(error)
      setPhotoUploadState((state) => ({
        ...state,
        [photoId]: {
          status: "error",
          componentId: photo.component_id,
          phase: photoPhase,
          previewUrl: currentState?.previewUrl,
          fileName: currentState?.fileName ?? "Inspection photo",
          errorMessage,
        },
      }))
      toast.error(errorMessage)
    }
  }

  async function deletePhotoRecord(photoId: string): Promise<void> {
    if (!powerSync) {
      return
    }

    const currentState = photoUploadState[photoId]
    if (currentState?.previewUrl) {
      URL.revokeObjectURL(currentState.previewUrl)
      previewUrlsRef.current.delete(currentState.previewUrl)
    }

    await deleteLocalPhoto(photoId)
    await deleteInspectionPhoto(powerSync, photoId)
    setPhotoUploadState((state) => {
      const nextState = { ...state }
      delete nextState[photoId]
      return nextState
    })
  }

  async function applyScoreChange(input: {
    itemId: string
    newScore: number
    componentId: string
    clearEvidence: boolean
  }): Promise<void> {
    if (!powerSync || !activeInspectionId) {
      return
    }

    await updateItemScore({
      database: powerSync,
      itemId: input.itemId,
      score: input.newScore,
    })

    const nextItems = itemsRef.current.map((item) =>
      item.id === input.itemId
        ? {
            ...item,
            score: input.newScore,
            damage_notes: input.clearEvidence ? "" : item.damage_notes,
          }
        : item
    )
    itemsRef.current = nextItems
    setItems(nextItems)

    if (input.clearEvidence) {
      await updateItemNotes({
        database: powerSync,
        itemId: input.itemId,
        damageNotes: "",
      })

      const photosToRemove = photos.filter(
        (photo) => photo.component_id === input.componentId
      )
      for (const photo of photosToRemove) {
        await deletePhotoRecord(photo.id)
      }

      setPhotos((currentPhotos) =>
        currentPhotos.filter(
          (photo) => photo.component_id !== input.componentId
        )
      )
    }

    await refreshActiveSheet(activeInspectionId)
    scheduleDraftSync(activeInspectionId)
  }

  function handleScoreChange(itemId: string, newScore: number) {
    if (!powerSync || !activeInspectionId) {
      return
    }

    const item = items.find((candidate) => candidate.id === itemId)
    if (!item) {
      return
    }

    const currentScore = item.score
    if (newScore === currentScore) {
      return
    }

    setDraftSavedLabel(null)

    const componentPhotos = photos.filter(
      (photo) => photo.component_id === item.component_id
    )
    const isUploading =
      Object.values(photoUploadState).some(
        (state) =>
          state.componentId === item.component_id &&
          state.status === "uploading"
      ) ||
      componentPhotos.some(
        (photo) => photoUploadState[photo.id]?.status === "uploading"
      )
    if (isUploading) {
      toast.error("Wait for upload to finish")
      return
    }

    const clearEvidence = shouldClearInspectionEvidence(currentScore, newScore)
    const hasEvidence =
      (item.damage_notes?.trim() ?? "").length > 0 || componentPhotos.length > 0

    if (clearEvidence && hasEvidence) {
      setPendingScoreChange({
        itemId,
        newScore,
        componentId: item.component_id,
      })
      setEvidenceClearDialogOpen(true)
      return
    }

    void applyScoreChange({
      itemId,
      newScore,
      componentId: item.component_id,
      clearEvidence,
    })
  }

  async function handlePhotoRemoved(photoId: string) {
    if (!powerSync || !activeInspectionId) {
      return
    }

    await deletePhotoRecord(photoId)
    await refreshActiveSheet(activeInspectionId)
    if (activeInspectionId) {
      scheduleDraftSync(activeInspectionId)
    }
  }

  async function handleNewInspection() {
    if (!powerSync || !cellId || !userId) {
      toast.error("Offline sync is not ready")
      return
    }
    if (inspectionsBlockedReason) {
      toast.error(inspectionsBlockedReason)
      return
    }
    setIsBusy(true)
    try {
      const organizationId =
        (await resolveOrganizationIdForSiteContext(powerSync, {
          siteId,
          cellId,
          sectionId: cell?.sectionId,
        })) ??
        httpSite?.organizationId ??
        null
      if (!organizationId) {
        toast.error("Site data is still loading. Wait a moment and try again.")
        return
      }

      const serverSnapshot = await listMyServerInspections().catch(() => null)
      const cellDrafts =
        serverSnapshot?.inspections.filter(
          (inspection) =>
            inspection.cell_id === cellId && inspection.status === "DRAFT"
        ) ?? []
      const newestFirst = [...cellDrafts].sort(
        (left, right) =>
          new Date(right.updated_at).getTime() -
          new Date(left.updated_at).getTime()
      )
      const existingServerDraft =
        newestFirst.find((inspection) =>
          serverSnapshot?.items.some(
            (item) => item.inspection_id === inspection.id && item.score > 0
          )
        ) ?? newestFirst[0]

      let inspectionId: string
      if (existingServerDraft && serverSnapshot) {
        serverSnapshotRef.current = serverSnapshot
        await ensureLocalInspectionFromServer(
          powerSync,
          { ...existingServerDraft, organization_id: organizationId },
          serverSnapshot.items
        )
        inspectionId = existingServerDraft.id
      } else {
        inspectionId = await openOrCreateDraft({
          database: powerSync,
          cellId,
          artisanId: userId,
          organizationId,
          components,
        })
      }
      setDraftSavedLabel(null)
      await ensureDraftInspectionItems(powerSync, inspectionId, components)
      setSheetItemsHydrated(false)
      setActiveInspectionId(inspectionId)
      activeInspectionIdRef.current = inspectionId
      setShowValidation(false)
      setPhotoUploadState({})
      await refreshActiveSheet(inspectionId)
      markDraftItemRowsEnsured(inspectionId)
      setSheetOpen(true)
      await refreshInspections()
      scheduleDraftSync(inspectionId)
    } catch (error) {
      console.warn("Failed to open inspection draft", error)
      toast.error(getPhotoSaveErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  async function handleDiscardDraft() {
    if (!powerSync || !activeInspectionId || !userId) {
      return
    }

    const inspectionId = activeInspectionId
    setIsBusy(true)
    try {
      await discardDraftInspection({
        database: powerSync,
        inspectionId,
        artisanId: userId,
      })
      setSheetOpen(false)
      setActiveInspectionId(null)
      activeInspectionIdRef.current = null
      setDraftSavedLabel(null)
      setShowValidation(false)
      setInspections((currentInspections) =>
        currentInspections.filter(
          (inspection) => inspection.id !== inspectionId
        )
      )
      setServerDrafts((currentDrafts) =>
        currentDrafts.filter((inspection) => inspection.id !== inspectionId)
      )
      if (serverSnapshotRef.current) {
        serverSnapshotRef.current = {
          inspections: serverSnapshotRef.current.inspections.filter(
            (inspection) => inspection.id !== inspectionId
          ),
          items: serverSnapshotRef.current.items.filter(
            (item) => item.inspection_id !== inspectionId
          ),
        }
      }
      await refreshInspections()
      toast.success("Draft inspection discarded.")
    } catch (error) {
      const message =
        error instanceof DiscardDraftInspectionError
          ? error.message
          : "Could not discard draft inspection."
      toast.error(message)
    } finally {
      setIsBusy(false)
    }
  }

  async function prepareDraftForSave(inspectionId: string) {
    if (!powerSync || !cellId || !userId) {
      throw new Error("Offline sync is not ready")
    }

    const existingInspection = await getInspectionById(powerSync, inspectionId)
    if (!existingInspection) {
      const organizationId =
        (await resolveOrganizationIdForSiteContext(powerSync, {
          siteId,
          cellId,
          sectionId: cell?.sectionId,
        })) ??
        httpSite?.organizationId ??
        site?.organizationId ??
        null
      if (!organizationId) {
        throw new Error(
          "Site data is still loading. Wait a moment and try again."
        )
      }

      const snapshot = await listMyServerInspections().catch(
        () => serverSnapshotRef.current
      )
      if (snapshot) {
        serverSnapshotRef.current = snapshot
      }

      const serverInspection = snapshot?.inspections.find(
        (inspection) => inspection.id === inspectionId
      )
      const timestamp = new Date().toISOString()
      await ensureLocalInspectionFromServer(
        powerSync,
        serverInspection
          ? { ...serverInspection, organization_id: organizationId }
          : {
              id: inspectionId,
              cell_id: cellId,
              artisan_id: userId,
              inspection_date: timestamp,
              status: "DRAFT",
              organization_id: organizationId,
              created_at: timestamp,
              updated_at: timestamp,
            },
        snapshot?.items ?? []
      )
      await ensureDraftInspectionItems(
        powerSync,
        inspectionId,
        componentsRef.current
      )
    }

    await writeVisibleInspectionScores(
      powerSync,
      inspectionId,
      itemsRef.current
    )
  }

  async function handleOpenInspection(inspectionId: string) {
    if (!powerSync) {
      toast.error("Offline sync is not ready")
      return
    }
    if (inspectionsBlockedReason) {
      toast.error(inspectionsBlockedReason)
      return
    }

    setIsBusy(true)
    try {
      itemsRef.current = []
      setItems([])
      const snapshot = await listMyServerInspections().catch(
        () => serverSnapshotRef.current
      )
      if (snapshot) {
        serverSnapshotRef.current = snapshot
      }
      const serverInspection = snapshot?.inspections.find(
        (inspection) => inspection.id === inspectionId
      )
      const organizationId =
        site?.organizationId ?? httpSite?.organizationId ?? ""
      if (serverInspection && organizationId) {
        await ensureLocalInspectionFromServer(
          powerSync,
          { ...serverInspection, organization_id: organizationId },
          snapshot?.items ?? []
        )
      }

      setSheetItemsHydrated(false)
      setDraftSavedLabel(null)
      setActiveInspectionId(inspectionId)
      activeInspectionIdRef.current = inspectionId
      setShowValidation(false)
      await ensureDraftInspectionItems(powerSync, inspectionId, components)
      await refreshActiveSheet(inspectionId)
      markDraftItemRowsEnsured(inspectionId)

      const inspection =
        inspections.find((row) => row.id === inspectionId) ??
        serverDrafts.find((row) => row.id === inspectionId)
      setSheetOpen(true)

      const openedStatus = inspection?.status ?? serverInspection?.status
      const openedArtisanId =
        inspection?.artisan_id ?? serverInspection?.artisan_id
      if (openedStatus === "DRAFT" && openedArtisanId === userId) {
        scheduleDraftSync(inspectionId)
      }
    } catch (error) {
      console.warn("Failed to open inspection", error)
      toast.error(getPhotoSaveErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {hierarchyOrphanedOnServer ? (
        <Alert variant="destructive">
          <AlertTitle>Site or cell not found on server</AlertTitle>
          <AlertDescription>
            This URL points to hierarchy that does not exist in the database
            anymore (often after a reset or re-seed). Local offline data may
            still show, but new inspections cannot sync until you open a current
            site. If the URL site id is wrong, we try to correct it from local
            data automatically. Open{" "}
            <button
              className="font-medium underline underline-offset-2"
              type="button"
              onClick={() => {
                navigate(
                  appRole === "ARTISAN"
                    ? "/artisan/assignments"
                    : "/operations/mining-sites"
                )
              }}
            >
              assignments or mining sites
            </button>{" "}
            and pick a valid site.
          </AlertDescription>
        </Alert>
      ) : null}
      <PageBackBreadcrumbs
        backTo={
          appRole === "ARTISAN" ? "/artisan/assignments" : `/sites/${siteId}`
        }
      >
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>{cell?.cellNumber ?? "Cell"}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </PageBackBreadcrumbs>

      <div className="flex flex-wrap gap-2">
        {canCapture ? (
          <Button
            disabled={isBusy || Boolean(inspectionsBlockedReason)}
            loading={isBusy}
            onClick={() => void handleNewInspection()}
            title={inspectionsBlockedReason ?? undefined}
            type="button"
          >
            + New Inspection
          </Button>
        ) : null}
        {canFileBreakdown(appRole) ? (
          <Button
            onClick={() => {
              setBreakdownOpen(true)
            }}
            type="button"
            variant="outline"
          >
            Report Breakdown
          </Button>
        ) : null}
      </div>

      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Search inspections"
          onChange={(event) => {
            setSearchTerm(event.target.value)
          }}
          placeholder="Search inspections"
          value={searchTerm}
        />
        <Select
          onValueChange={(value) => {
            if (value === "ALL" || value === "DRAFT" || value === "SUBMITTED") {
              setStatusFilter(value)
            }
          }}
          value={statusFilter}
        >
          <SelectTrigger aria-label="Filter by status" className="sm:w-56">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="SUBMITTED">Submitted</SelectItem>
          </SelectContent>
        </Select>
        {showOthers ? (
          <Select
            onValueChange={(value) => {
              setArtisanFilter(value)
            }}
            value={artisanFilter}
          >
            <SelectTrigger aria-label="Filter by artisan" className="sm:w-56">
              <SelectValue placeholder="All Artisans" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Artisans</SelectItem>
              {artisanFilterOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      {filteredInspections.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No inspections match the current filters.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Cell No.</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Artisan</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredInspections.map((inspection) => (
              <TableRow key={inspection.id}>
                <TableCell>
                  {new Date(inspection.inspection_date).toLocaleString()}
                </TableCell>
                <TableCell>{cell?.cellNumber ?? "—"}</TableCell>
                <TableCell>{inspection.status}</TableCell>
                <TableCell>
                  <InspectionArtisanCell
                    artisanId={inspection.artisan_id}
                    currentUserId={userId}
                    currentUserImage={session?.user?.image}
                    currentUserName={session?.user?.name}
                    usersById={usersById}
                  />
                </TableCell>
                <TableCell className="space-x-2">
                  {inspection.status === "DRAFT" &&
                  inspection.artisan_id === userId ? (
                    <Button
                      onClick={() => {
                        void handleOpenInspection(inspection.id)
                      }}
                      type="button"
                      variant="outline"
                    >
                      Continue
                    </Button>
                  ) : null}
                  {canViewInspectionScores(inspection) ? (
                    <LinkButton
                      size="sm"
                      to={`/sites/${siteId}/cells/${cellId}/inspections/${inspection.id}`}
                      variant="outline"
                    >
                      <BarChart3 className="size-4" />
                      View scores
                    </LinkButton>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <InspectionSheet
        canSubmit={canSubmitInspection}
        cellNumber={cell?.cellNumber ?? "this cell"}
        components={components}
        draftSyncProgress={draftSyncProgress}
        hasMissingComponentRows={hasMissingComponentRows}
        isBusy={isBusy}
        sheetContentReady={sheetContentReady}
        onContinueDraft={() => {
          void repairInspectionComponentRows()
        }}
        onStartNewInspection={() => {
          setSheetOpen(false)
          void handleNewInspection()
        }}
        items={items}
        lockedComponentId={lockedComponentId}
        lockedMissingPhase={lockedMissingPhase}
        onDiscard={() => {
          void handleDiscardDraft()
        }}
        onNotesChange={(itemId, notes) => {
          if (!powerSync) {
            return
          }
          void updateItemNotes({
            database: powerSync,
            itemId,
            damageNotes: notes,
          }).then(() => {
            if (activeInspectionId) {
              void refreshActiveSheet(activeInspectionId)
              scheduleDraftSync(activeInspectionId)
            }
          })
        }}
        onOpenChange={(open) => {
          setSheetOpen(open)
          if (!open) {
            setShowValidation(false)
            setDraftSavedLabel(null)
          }
        }}
        onPhotoRemoved={(photoId) => {
          void handlePhotoRemoved(photoId)
        }}
        onPhotoSelected={(componentId, file, phase) => {
          void handlePhotoSelected(componentId, file, phase)
        }}
        onRetryPhotoUpload={(photoId) => {
          void handleRetryPhotoUpload(photoId)
        }}
        savedLabel={draftSavedLabel}
        onSaveDraft={() => {
          if (!powerSync || !activeInspectionId) {
            return
          }
          const inspectionId = activeInspectionId
          setIsBusy(true)
          setDraftSavedLabel(null)
          void prepareDraftForSave(inspectionId)
            .then(() => syncDraftNow(inspectionId))
            .then(() =>
              confirmDraftScoresOnServer(inspectionId, itemsRef.current)
            )
            .then(async () => {
              const pendingCount = await countPendingCrudForInspection(
                powerSync,
                inspectionId
              )
              await refreshInspections()
              const snapshot = await listMyServerInspections().catch(() => null)
              if (snapshot) {
                serverSnapshotRef.current = snapshot
                const organizationId =
                  site?.organizationId ?? httpSite?.organizationId ?? ""
                setServerDrafts(
                  snapshot.inspections
                    .filter(
                      (inspection) =>
                        inspection.cell_id === cellId &&
                        inspection.status === "DRAFT"
                    )
                    .map((inspection) => ({
                      ...inspection,
                      organization_id: organizationId,
                    }))
                )
              }
              if (pendingCount > 0) {
                toast.error("Draft is still uploading. Try Save Draft again.")
                return
              }

              setDraftSavedLabel("Draft saved")
              toast.success("Draft saved")
            })
            .catch((error) => {
              const message =
                error instanceof Error && error.message.length > 0
                  ? error.message
                  : "Could not save draft"
              toast.error(message)
            })
            .finally(() => {
              setIsBusy(false)
            })
        }}
        onScoreChange={(itemId, score) => {
          handleScoreChange(itemId, score)
        }}
        onSubmit={() => {
          if (!powerSync || !activeInspectionId) {
            return
          }
          if (submissionIssues.length > 0) {
            setShowValidation(true)
            toast.error(
              submissionIssues[0]?.message ?? "Inspection is incomplete"
            )
            return
          }

          if (!draftSyncProgress.readyForSubmit) {
            toast.error(draftSyncProgress.label)
            return
          }
          void (async () => {
            setIsBusy(true)
            try {
              const flushResult = await flushPendingPhotoUploads(powerSync)
              if (flushResult.failedCount > 0 && !navigator.onLine) {
                toast.error(
                  "Photo uploads are still pending. Reconnect and try again."
                )
                return
              }

              if (flushResult.failedCount > 0) {
                toast.error(flushResult.errors[0] ?? "Photo uploads failed")
                return
              }

              await refreshActiveSheet(activeInspectionId)
              const refreshedPhotos = await getInspectionPhotos(
                powerSync,
                activeInspectionId
              )
              if (
                refreshedPhotos.some((photo) => photo.storage_key.length === 0)
              ) {
                toast.error("Wait for photos to finish uploading before submit")
                return
              }

              await prepareDraftForSave(activeInspectionId)
              await syncDraftNow(activeInspectionId)
              await confirmDraftScoresOnServer(
                activeInspectionId,
                itemsRef.current
              )
              const pendingCrud = await flushPendingCrudQueue(powerSync)
              if (pendingCrud.remainingCount > 0) {
                toast.error(
                  "Draft changes are still queued. Use Offline Sync to retry, then submit again."
                )
                return
              }

              await markInspectionSubmitted(powerSync, activeInspectionId)
              try {
                await syncDraftNow(activeInspectionId)
              } catch (submitError) {
                await revertSubmittedInspectionToDraft(
                  powerSync,
                  activeInspectionId
                )
                throw submitError
              }

              toast.success("Inspection submitted")
              setSheetOpen(false)
              setShowValidation(false)
              await refreshInspections()
            } catch (submitError) {
              console.warn("Inspection submit upload failed", submitError)
              toast.error(getPhotoSaveErrorMessage(submitError))
            } finally {
              setIsBusy(false)
            }
          })()
        }}
        open={sheetOpen}
        photoStates={photoUploadState}
        photos={sheetPhotos}
        showValidation={showValidation}
        validationIssues={submissionIssues}
      />

      <InspectionEvidenceClearDialog
        onConfirm={() => {
          if (!pendingScoreChange) {
            return
          }

          void applyScoreChange({
            ...pendingScoreChange,
            clearEvidence: true,
          }).then(() => {
            setEvidenceClearDialogOpen(false)
            setPendingScoreChange(null)
          })
        }}
        onOpenChange={(open) => {
          setEvidenceClearDialogOpen(open)
          if (!open) {
            setPendingScoreChange(null)
          }
        }}
        open={evidenceClearDialogOpen}
      />

      <BreakdownDialog
        cellId={cellId ?? ""}
        components={components}
        isPending={createBreakdown.isPending}
        onOpenChange={setBreakdownOpen}
        onSubmit={async (values) => {
          await createBreakdown.mutateAsync(values)
          toast.success("Breakdown report submitted")
          setBreakdownOpen(false)
        }}
        open={breakdownOpen}
      />
    </div>
  )
}
