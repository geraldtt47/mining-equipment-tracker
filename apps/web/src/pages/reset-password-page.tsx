import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useNavigate, useSearchParams } from "react-router-dom"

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
import { resetPasswordSchema } from "@repo/domain-users/schemas"
import type { ResetPasswordFormValues } from "@repo/domain-users/schemas"
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const token = searchParams.get("token")
  const tokenError = searchParams.get("error")

  const invalidTokenMessage = useMemo(() => {
    if (tokenError === "INVALID_TOKEN") {
      return "This reset link is invalid or has expired. Request a new one."
    }
    if (!token) {
      return "Missing reset token. Request a new password reset email."
    }
    return null
  }, [token, tokenError])

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  })

  const isSubmitting = form.formState.isSubmitting

  async function onSubmit(values: ResetPasswordFormValues) {
    if (!token) {
      return
    }

    setErrorMessage(null)

    const { error } = await authClient.resetPassword({
      newPassword: values.password,
      token,
    })

    if (error) {
      setErrorMessage(error.message ?? "Could not reset password. Try again.")
      return
    }

    toast.success("Password updated.")
    navigate("/login", { replace: true })
  }

  return (
    <AuthPageShell>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Set a New Password</CardTitle>
          <CardDescription>
            Choose a password with at least 8 characters.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {invalidTokenMessage ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-destructive" role="alert">
                {invalidTokenMessage}
              </p>
              <p className="text-center text-sm">
                <Link
                  to="/forgot-password"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Request a New Reset Link
                </Link>
              </p>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="reset-password">New Password</FieldLabel>
                  <Input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    {...form.register("password")}
                  />
                  <FieldError errors={[form.formState.errors.password]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="reset-confirm-password">
                    Confirm Password
                  </FieldLabel>
                  <Input
                    id="reset-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    {...form.register("confirmPassword")}
                  />
                  <FieldError
                    errors={[form.formState.errors.confirmPassword]}
                  />
                </Field>
                {errorMessage ? (
                  <p className="text-sm text-destructive" role="alert">
                    {errorMessage}
                  </p>
                ) : null}
                <Field>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Spinner className="mr-2" />
                        Saving…
                      </>
                    ) : (
                      "Save Password"
                    )}
                  </Button>
                </Field>
                <p className="text-center text-sm">
                  <Link
                    to="/login"
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    Back to Login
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
