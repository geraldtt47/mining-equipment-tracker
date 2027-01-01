import { Navigate } from "react-router-dom"

import { LinkButton } from "@/components/link-button.tsx"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@repo/ui/components/empty"
import { ListSkeleton } from "@/components/skeletons/list-skeleton.tsx"
import { getStoredSiteId } from "@/lib/selected-site.ts"
import { useSitesQuery } from "@repo/domain-hierarchy/api"

export function SitesIndexPage() {
  const { data: sites = [], isPending } = useSitesQuery()

  if (isPending) {
    return <ListSkeleton rowCount={3} />
  }

  const activeSites = sites.filter((site) => !site.archivedAt)
  const storedSiteId = getStoredSiteId()
  const fallbackSite =
    activeSites.find((site) => site.id === storedSiteId) ?? activeSites[0]

  if (fallbackSite) {
    return <Navigate replace to={`/sites/${fallbackSite.id}`} />
  }

  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>No Mining Sites</EmptyTitle>
        <EmptyDescription>
          Browse mining sites from Site Operations or configure them in Platform
          Administration.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex flex-col gap-2 sm:flex-row">
        <LinkButton
          className="min-h-11"
          to="/operations/mining-sites"
          variant="outline"
        >
          Browse Mining Sites
        </LinkButton>
        <LinkButton className="min-h-11" to="/admin/mining-sites">
          Open Mining Sites Setup
        </LinkButton>
      </EmptyContent>
    </Empty>
  )
}
