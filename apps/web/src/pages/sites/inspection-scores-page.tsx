import { useMemo, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"

import {
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@repo/ui/components/breadcrumb"
import { Card, CardContent } from "@repo/ui/components/card"

import { InspectionScoresView } from "@/components/inspection/inspection-scores-view.tsx"
import { PageBackBreadcrumbs } from "@/components/layout/page-back-breadcrumbs.tsx"
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton.tsx"
import { useInspectionDetail } from "@/hooks/use-inspection-detail.ts"
import { authClient } from "@/lib/auth-client.ts"
import {
  exportInspectionPdf,
  resolvePhotoDataUrlFromViewUrl,
} from "@/lib/inspections/export-inspection-pdf.ts"
import { resolveExportLogoDataUrl } from "@/lib/settings/resolve-export-logo.ts"
import { getSessionAppRole } from "@/lib/session-app-role.ts"
import {
  useCellQuery,
  useComponentsQuery,
  useSectionsQuery,
  useSiteQuery,
} from "@repo/domain-hierarchy/api"
import { useMediaViewMutation } from "@repo/domain-inspections/api"
import { useExportSettingsQuery, useUsersQuery } from "@repo/domain-users/api"
import { parseAppRole } from "@repo/domain-users/services"

export function InspectionScoresPage() {
  const { siteId, cellId, inspectionId } = useParams()
  const { data: session } = authClient.useSession()
  const appRole = parseAppRole(getSessionAppRole(session?.user))
  const userId = session?.user?.id ?? ""
  const showOthers = appRole === "ADMIN" || appRole === "MANAGER"

  const { data: site } = useSiteQuery(siteId)
  const { data: cell } = useCellQuery(cellId)
  const { data: sections = [] } = useSectionsQuery(siteId)
  const { data: components = [] } = useComponentsQuery(siteId)
  const { data: users = [] } = useUsersQuery({
    enabled: showOthers,
    status: "all",
  })
  const { data: exportSettings } = useExportSettingsQuery()
  const mediaView = useMediaViewMutation()

  const { inspection, items, photos, isPending, error } = useInspectionDetail({
    siteId,
    inspectionId,
  })

  const [imageUrls, setImageUrls] = useState<Record<string, string>>({})
  const [isExporting, setIsExporting] = useState(false)

  const sectionName = useMemo(() => {
    if (!cell?.sectionId) {
      return "—"
    }

    return (
      sections.find((section) => section.id === cell.sectionId)?.name ?? "—"
    )
  }, [cell, sections])

  const artisanName = useMemo(() => {
    if (!inspection) {
      return "—"
    }

    if (inspection.artisan_id === userId) {
      return "You"
    }

    return (
      users.find((user) => user.id === inspection.artisan_id)?.name ??
      "Unassigned"
    )
  }, [inspection, userId, users])

  const canViewInspection = useMemo(() => {
    if (!inspection || inspection.status !== "SUBMITTED") {
      return false
    }

    if (showOthers) {
      return true
    }

    return inspection.artisan_id === userId
  }, [inspection, showOthers, userId])

  async function loadPhotos(
    storageKeys: string[]
  ): Promise<Record<string, string>> {
    const nextUrls: Record<string, string> = {}

    for (const storageKey of storageKeys) {
      if (imageUrls[storageKey]) {
        nextUrls[storageKey] = imageUrls[storageKey]
        continue
      }

      try {
        const result = await mediaView.mutateAsync(storageKey)
        nextUrls[storageKey] = result.viewUrl
      } catch {
        // Skip photos that cannot be loaded.
      }
    }

    if (Object.keys(nextUrls).length > 0) {
      setImageUrls((current) => ({ ...current, ...nextUrls }))
    }

    return { ...imageUrls, ...nextUrls }
  }

  async function handleExportPdf() {
    if (!inspection || !cell) {
      return
    }

    setIsExporting(true)

    try {
      const allStorageKeys = photos
        .map((photo) => photo.storage_key)
        .filter((storageKey) => storageKey.length > 0)
      const viewUrlByStorageKey = await loadPhotos(allStorageKeys)

      for (const storageKey of allStorageKeys) {
        if (viewUrlByStorageKey[storageKey]) {
          continue
        }

        try {
          const result = await mediaView.mutateAsync(storageKey)
          viewUrlByStorageKey[storageKey] = result.viewUrl
        } catch {
          // Best-effort photo loading for PDF export.
        }
      }

      const exportLogoDataUrl = await resolveExportLogoDataUrl(
        exportSettings?.exportLogoStorageKey,
        async (storageKey) => (await mediaView.mutateAsync(storageKey)).viewUrl
      )

      await exportInspectionPdf({
        filename: `${cell.cellNumber}-inspection-${inspection.inspection_date.slice(0, 10)}.pdf`,
        siteName: site?.name ?? "Site",
        sectionName,
        cellNumber: cell.cellNumber,
        artisanName,
        inspectionDate: inspection.inspection_date,
        status: inspection.status,
        components,
        items,
        photos,
        exportLogoDataUrl,
        resolvePhotoDataUrl: async (storageKey) => {
          const viewUrl = viewUrlByStorageKey[storageKey]
          if (!viewUrl) {
            return null
          }

          return resolvePhotoDataUrlFromViewUrl(viewUrl)
        },
      })
    } finally {
      setIsExporting(false)
    }
  }

  if (!siteId || !cellId || !inspectionId) {
    return <Navigate replace to="/" />
  }

  const backTo = `/sites/${siteId}/cells/${cellId}`

  if (isPending) {
    return (
      <div className="flex flex-col gap-4">
        <PageBackBreadcrumbs backTo={backTo}>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Inspection scores</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </PageBackBreadcrumbs>
        <DashboardSkeleton />
      </div>
    )
  }

  if (!inspection || !canViewInspection || error) {
    return (
      <div className="flex flex-col gap-4">
        <PageBackBreadcrumbs backTo={backTo}>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Inspection scores</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </PageBackBreadcrumbs>
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">
              {error ??
                "This inspection is not available or has not been submitted yet."}
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <PageBackBreadcrumbs backTo={backTo}>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to={backTo}>{cell?.cellNumber ?? "Cell"}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Inspection scores</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </PageBackBreadcrumbs>

      <InspectionScoresView
        artisanName={artisanName}
        cellNumber={cell?.cellNumber ?? "—"}
        components={components}
        imageUrls={imageUrls}
        inspectionDate={inspection.inspection_date}
        isExporting={isExporting}
        isLoadingImage={mediaView.isPending}
        items={items}
        onExportPdf={() => {
          void handleExportPdf()
        }}
        onLoadPhotos={(storageKeys) => {
          void loadPhotos(storageKeys)
        }}
        photos={photos}
        sectionName={sectionName}
        siteName={site?.name ?? "Site"}
        status={inspection.status}
      />
    </div>
  )
}
