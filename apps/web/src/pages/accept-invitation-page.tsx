import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useNavigate, useParams } from "react-router-dom"

import { Button } from "@repo/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@repo/ui/components/field"
import { Input } from "@repo/ui/components/input"
import { Spinner } from "@repo/ui/components/spinner"
import { toast } from "@/lib/toast.ts"
import { AuthPageShell } from "@/components/auth-page-shell.tsx"
import { authClient } from "@/lib/auth-client.ts"
import { acceptInvitationSignUpSchema } from "@repo/domain-users/schemas"
import type { AcceptInvitationSignUpValues } from "@repo/domain-users/schemas"
import { getRoleHomePathForUser } from "@repo/domain-users/services"
import { apiRequest } from "@repo/shared/http"

type InvitationDetails = {
  email: string
  organizationName: string
}

function getOrganizationName(invitation: {
  organizationName?: string
  organization?: { name?: string }
}): string {
  return (
    invitation.organizationName ?? invitation.organization?.name ?? "ConMon"
  )
}

export function AcceptInvitationPage() {
  const { id: invitationId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: session, isPending: isSessionPending } = authClient.useSession()

  const [invitation, setInvitation] = useState<InvitationDetails | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isAccepting, setIsAccepting] = useState(false)

  const form = useForm<AcceptInvitationSignUpValues>({
    resolver: zodResolver(acceptInvitationSignUpSchema),
    defaultValues: {
      name: "",
      password: "",
    },
  })

  useEffect(() => {
    if (!invitationId) {
      return
    }

    const invitationIdToLoad = invitationId
    let isCancelled = false

    async function loadInvitation() {
      const { data, error } = await authClient.organization.getInvitation({
        query: { id: invitationIdToLoad },
      })

      if (isCancelled) {
        return
      }

      if (error || !data) {
        setLoadError(
          error?.message ?? "This invitation is invalid or has expired."
        )
        return
      }

      setInvitation({
        email: data.email,
        organizationName: getOrganizationName(data),
      })
    }

    void loadInvitation()

    return () => {
      isCancelled = true
    }
  }, [invitationId])

  async function acceptAndRedirect() {
    if (!invitationId) {
      return
    }

    const { error } = await authClient.organization.acceptInvitation({
      invitationId,
    })

    if (error) {
      setActionError(error.message ?? "Could not accept invitation.")
      return
    }

    toast.success("Invitation accepted.")
    const sessionAfterAccept = await authClient.getSession()
    const acceptedUserId = sessionAfterAccept.data?.user?.id

    if (acceptedUserId) {
      try {
        await apiRequest(`/api/users/${acceptedUserId}/assign-avatar`, {
          method: "POST",
        })
      } catch {
        // Avatar assignment is best-effort after invite acceptance.
      }
    }

    const homePath = getRoleHomePathForUser(sessionAfterAccept.data?.user)
    navigate(homePath === "/" ? "/admin/overview" : homePath, { replace: true })
  }

  async function handleAcceptExistingSession() {
    setActionError(null)
    setIsAccepting(true)

    try {
      if (
        invitation &&
        session?.user.email &&
        session.user.email.toLowerCase() !== invitation.email.toLowerCase()
      ) {
        setActionError(
          "You are signed in with a different email than this invitation."
        )
        return
      }

      await acceptAndRedirect()
    } finally {
      setIsAccepting(false)
    }
  }

  async function onSignUpAndAccept(values: AcceptInvitationSignUpValues) {
    if (!invitation || !invitationId) {
      return
    }

    setActionError(null)

    const { error: signUpError } = await authClient.signUp.email({
      name: values.name,
      email: invitation.email,
      password: values.password,
    })

    if (signUpError) {
      setActionError(
        signUpError.message ?? "Could not create account. Try signing in."
      )
      return
    }

    await acceptAndRedirect()
  }

  if (isSessionPending) {
    return (
      <AuthPageShell>
        <div className="flex justify-center">
          <Spinner className="size-8" />
        </div>
      </AuthPageShell>
    )
  }

  if (loadError || !invitationId) {
    return (
      <AuthPageShell>
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Invitation Unavailable</CardTitle>
            <CardDescription>
              Ask an admin to send a new invitation if you still need access.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-destructive" role="alert">
              {loadError ?? "Missing invitation id."}
            </p>
            <p className="text-center text-sm">
              <Link
                to="/login"
                className="text-primary underline-offset-4 hover:underline"
              >
                Back to Login
              </Link>
            </p>
          </CardContent>
        </Card>
      </AuthPageShell>
    )
  }

  if (!invitation) {
    return (
      <AuthPageShell>
        <div className="flex justify-center">
          <Spinner className="size-8" />
        </div>
      </AuthPageShell>
    )
  }

  const loginHref = `/login?redirect=${encodeURIComponent(`/accept-invitation/${invitationId}`)}`

  return (
    <AuthPageShell>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            Join {invitation.organizationName}
          </CardTitle>
          <CardDescription>Invitation for {invitation.email}</CardDescription>
        </CardHeader>
        <CardContent>
          {session ? (
            <div className="flex flex-col gap-4">
              {actionError ? (
                <p className="text-sm text-destructive" role="alert">
                  {actionError}
                </p>
              ) : null}
              <Button
                type="button"
                onClick={() => {
                  void handleAcceptExistingSession()
                }}
                disabled={isAccepting}
              >
                {isAccepting ? (
                  <>
                    <Spinner className="mr-2" />
                    Accepting…
                  </>
                ) : (
                  "Accept Invitation"
                )}
              </Button>
              <p className="text-center text-sm">
                <Link
                  to="/login"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Use a Different Account
                </Link>
              </p>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSignUpAndAccept)}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="invite-name">Name</FieldLabel>
                  <Input
                    id="invite-name"
                    autoComplete="name"
                    {...form.register("name")}
                  />
                  <FieldError errors={[form.formState.errors.name]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="invite-password">Password</FieldLabel>
                  <Input
                    id="invite-password"
                    type="password"
                    autoComplete="new-password"
                    {...form.register("password")}
                  />
                  <FieldError errors={[form.formState.errors.password]} />
                </Field>
                {actionError ? (
                  <p className="text-sm text-destructive" role="alert">
                    {actionError}
                  </p>
                ) : null}
                <Field>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={form.formState.isSubmitting}
                  >
                    {form.formState.isSubmitting ? (
                      <>
                        <Spinner className="mr-2" />
                        Creating account…
                      </>
                    ) : (
                      "Create Account and Join"
                    )}
                  </Button>
                </Field>
                <p className="text-center text-sm">
                  Already have an account?{" "}
                  <Link
                    to={loginHref}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    Sign in
                  </Link>
                </p>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </AuthPageShell>
  )
}
