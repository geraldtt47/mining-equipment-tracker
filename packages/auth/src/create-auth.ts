import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { admin, organization } from "better-auth/plugins"
import {
  InvitationEmail,
  PasswordResetEmail,
  renderEmail,
  renderEmailPlainText,
} from "@repo/email"
import { prisma } from "@repo/database"
import { createElement } from "react"
import { sendMail } from "./mailer"

function getBaseUrl(): string {
  return process.env.BETTER_AUTH_URL ?? "http://localhost:3000"
}

function getWebOrigin(): string {
  return process.env.CLIENT_ORIGIN ?? getBaseUrl()
}

function getInviteLink(invitationId: string): string {
  return `${getWebOrigin()}/accept-invitation/${invitationId}`
}

export function createAuth() {
  return betterAuth({
    appName: "ConMon",
    basePath: "/api/auth",
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: getBaseUrl(),
    trustedOrigins: [
      process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
      process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    ].filter(Boolean) as string[],
    database: prismaAdapter(prisma, {
      provider: "postgresql",
    }),
    emailAndPassword: {
      enabled: true,
      async sendResetPassword({ user, url }) {
        const html = await renderEmail(
          createElement(PasswordResetEmail, {
            resetLink: url,
            userName: user.name,
          })
        )
        const text = await renderEmailPlainText(
          createElement(PasswordResetEmail, {
            resetLink: url,
            userName: user.name,
          })
        )
        await sendMail({
          to: user.email,
          subject: "Reset your ConMon password",
          html,
          text,
        })
      },
    },
    user: {
      additionalFields: {
        appRole: {
          type: "string",
          required: false,
          defaultValue: "ARTISAN",
          input: false,
        },
        canCreateSites: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },
    plugins: [
      organization({
        allowUserToCreateOrganization: false,
        requireEmailVerificationOnInvitation: false,
        async sendInvitationEmail(data) {
          const inviteLink = getInviteLink(data.id)
          const html = await renderEmail(
            createElement(InvitationEmail, {
              inviteLink,
              inviterName: data.inviter.user.name,
              organizationName: data.organization.name,
              role: data.role,
            })
          )
          const text = await renderEmailPlainText(
            createElement(InvitationEmail, {
              inviteLink,
              inviterName: data.inviter.user.name,
              organizationName: data.organization.name,
              role: data.role,
            })
          )
          await sendMail({
            to: data.email,
            subject: `Invitation to join ${data.organization.name} on ConMon`,
            html,
            text,
          })
        },
      }),
      admin({
        defaultRole: "user",
      }),
    ],
  })
}

export type Auth = ReturnType<typeof createAuth>

let authInstance: Auth | null = null

export function getAuth(): Auth {
  if (!authInstance) {
    authInstance = createAuth()
  }
  return authInstance
}
