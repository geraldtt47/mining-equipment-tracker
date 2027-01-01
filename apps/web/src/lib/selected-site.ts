const SELECTED_SITE_STORAGE_KEY = "conmon.selectedSiteId"
export const SELECTED_SITE_CHANGED_EVENT = "conmon-selected-site"

export function getStoredSiteId(): string | null {
  try {
    return localStorage.getItem(SELECTED_SITE_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredSiteId(siteId: string): void {
  try {
    localStorage.setItem(SELECTED_SITE_STORAGE_KEY, siteId)
    window.dispatchEvent(new Event(SELECTED_SITE_CHANGED_EVENT))
  } catch {
    // Ignore quota / private-mode failures.
  }
}

export function clearStoredSiteId(): void {
  try {
    localStorage.removeItem(SELECTED_SITE_STORAGE_KEY)
    window.dispatchEvent(new Event(SELECTED_SITE_CHANGED_EVENT))
  } catch {
    // Ignore quota / private-mode failures.
  }
}
