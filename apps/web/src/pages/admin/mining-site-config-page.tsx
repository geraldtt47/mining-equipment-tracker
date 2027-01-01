import { useParams } from "react-router-dom"
import { SiteDetailView } from "@/components/sites/site-detail-view.tsx"

export function AdminMiningSiteConfigPage() {
  const { siteId } = useParams()

  if (!siteId) {
    return null
  }

  return <SiteDetailView mode="config" siteId={siteId} />
}
