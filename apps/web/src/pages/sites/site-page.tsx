import { useParams } from "react-router-dom"
import { SiteDetailView } from "@/components/sites/site-detail-view.tsx"

export function SitePage() {
  const { siteId } = useParams()

  if (!siteId) {
    return null
  }

  return <SiteDetailView mode="operations" siteId={siteId} />
}
