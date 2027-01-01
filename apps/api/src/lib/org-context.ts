import type { Request, Response, NextFunction } from "express"
import { prisma } from "./db"

import { getRequestAuthUser, requireSession } from "./auth-middleware"

export type RequestOrgContext = {
  organizationId: string
  userId: string
}

const requestOrgContexts = new WeakMap<Request, RequestOrgContext>()

export function getRequestOrgContext(request: Request): RequestOrgContext | undefined {
  return requestOrgContexts.get(request)
}

export const requireOrgMember = [
  requireSession,
  async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    const authUser = getRequestAuthUser(request)

    if (!authUser) {
      response.status(401).json({
        error: "Unauthorized",
        message: "Authentication required",
      })
      return
    }

    const member = await prisma.member.findFirst({
      where: { userId: authUser.id },
      select: { organizationId: true },
    })

    if (!member) {
      response.status(403).json({
        error: "Forbidden",
        message: "Organization membership required",
      })
      return
    }

    requestOrgContexts.set(request, {
      organizationId: member.organizationId,
      userId: authUser.id,
    })

    next()
  },
]
