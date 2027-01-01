import type { NextFunction, Request, RequestHandler, Response } from "express"
import { fromNodeHeaders } from "better-auth/node"

import { getAuth } from "@repo/auth"
import { parseAppRole } from "@repo/domain-users/services"
import type { AppRole } from "@repo/shared/schemas/roles"

export type RequestAuthUser = {
  id: string
  email: string
  name: string
  appRole?: unknown
  canCreateSites?: unknown
  image?: string | null
}

const requestAuthUsers = new WeakMap<Request, RequestAuthUser>()

export function getRequestAuthUser(
  request: Request
): RequestAuthUser | undefined {
  return requestAuthUsers.get(request)
}

function sendUnauthorized(response: Response): void {
  response.status(401).json({
    error: "Unauthorized",
    message: "Authentication required",
  })
}

export async function requireSession(
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> {
  try {
    const session = await getAuth().api.getSession({
      headers: fromNodeHeaders(request.headers),
    })

    if (!session) {
      sendUnauthorized(response)
      return
    }

    const sessionUser = session.user as RequestAuthUser

    requestAuthUsers.set(request, {
      id: sessionUser.id,
      email: sessionUser.email,
      name: sessionUser.name,
      appRole: sessionUser.appRole,
      canCreateSites: sessionUser.canCreateSites,
      image: sessionUser.image ?? null,
    })

    next()
  } catch {
    sendUnauthorized(response)
  }
}

export function requireAppRole(...allowedRoles: AppRole[]): RequestHandler[] {
  return [
    requireSession,
    (request: Request, response: Response, next: NextFunction) => {
      const appRole = parseAppRole(getRequestAuthUser(request)?.appRole)

      if (!appRole || !allowedRoles.includes(appRole)) {
        response.status(403).json({
          error: "Forbidden",
          message: "Insufficient role",
        })
        return
      }

      next()
    },
  ]
}
