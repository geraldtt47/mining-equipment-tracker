import { useEffect, useRef, useState } from "react"
import { useLocation, useParams } from "react-router-dom"
import { useLocalSites } from "@/hooks/use-local-hierarchy.ts"

import {
  getStoredSiteId,
  SELECTED_SITE_CHANGED_EVENT,
  setStoredSiteId,
} from "@/lib/selected-site.ts"

export function useActiveSiteId(): string | undefined {
  const { siteId: routeSiteId } = useParams()
  const location = useLocation()
  const { sites } = useLocalSites()
  const [storedSiteId, setStoredSiteIdState] = useState<string | null>(() => getStoredSiteId())
  const lastPersistedSiteIdRef = useRef<string | null>(getStoredSiteId())

  useEffect(() => {
    function syncStoredSite() {
      setStoredSiteIdState(getStoredSiteId())
    }

    window.addEventListener(SELECTED_SITE_CHANGED_EVENT, syncStoredSite)
    window.addEventListener("storage", syncStoredSite)
    return () => {
      window.removeEventListener(SELECTED_SITE_CHANGED_EVENT, syncStoredSite)
      window.removeEventListener("storage", syncStoredSite)
    }
  }, [])

  const isSiteRoute = location.pathname.startsWith("/sites/")
  const activeSiteId = (isSiteRoute ? routeSiteId : undefined) ?? storedSiteId ?? sites[0]?.id

  useEffect(() => {
    if (!activeSiteId || activeSiteId === lastPersistedSiteIdRef.current) {
      return
    }

    lastPersistedSiteIdRef.current = activeSiteId
    setStoredSiteId(activeSiteId)
    setStoredSiteIdState(activeSiteId)
  }, [activeSiteId])

  return activeSiteId
}
