import { inferAdditionalFields, organizationClient } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

function getAuthBaseUrl(): string {
  if (import.meta.env.DEV) {
    return window.location.origin
  }
  return import.meta.env.VITE_API_URL ?? window.location.origin
}

export const authClient = createAuthClient({
  baseURL: getAuthBaseUrl(),
  plugins: [
    inferAdditionalFields({
      user: {
        appRole: {
          type: "string",
          required: false,
        },
        canCreateSites: {
          type: "boolean",
          required: false,
        },
      },
    }),
    organizationClient(),
  ],
})
