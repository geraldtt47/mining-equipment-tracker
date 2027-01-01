import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff } from "lucide-react"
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@repo/ui/components/input-group"
import { Spinner } from "@repo/ui/components/spinner"
import { toast } from "@/lib/toast.ts"
import { authClient } from "@/lib/auth-client.ts"
import { loginFormSchema } from "@repo/domain-users/schemas"
import type { LoginFormValues } from "@repo/domain-users/schemas"
import { getRoleHomePathForUser } from "@repo/domain-users/services"

function getSafeRedirectPath(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null
  }

  return value
}

export function LoginForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [authError, setAuthError] = useState<string | null>(null)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  const isSubmitting = form.formState.isSubmitting

  async function onSubmit(values: LoginFormValues) {
    setAuthError(null)

    const { data, error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    })

    if (error) {
      setAuthError(error.message ?? "Invalid email or password")
      return
    }

    toast.success("Signed in.")
    const redirectPath = getSafeRedirectPath(searchParams.get("redirect"))
    const homePath = getRoleHomePathForUser(data?.user)
    navigate(
      redirectPath ?? (homePath === "/" ? "/admin/overview" : homePath),
      {
        replace: true,
      }
    )
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <img
          src="/logo-email.png"
          alt="ConMon"
          className="mx-auto h-12 w-auto object-contain"
          width={200}
          height={48}
        />
        <CardTitle className="text-xl">Welcome Back</CardTitle>
        <CardDescription>Sign in with your ConMon account</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field
              data-invalid={Boolean(form.formState.errors.email) || undefined}
            >
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@admin.com"
                aria-invalid={Boolean(form.formState.errors.email) || undefined}
                {...form.register("email")}
              />
              <FieldError errors={[form.formState.errors.email]} />
            </Field>
            <Field
              data-invalid={
                Boolean(form.formState.errors.password) || undefined
              }
            >
              <div className="flex items-center">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link
                  to="/forgot-password"
                  className="ml-auto text-sm text-primary underline-offset-4 hover:underline"
                >
                  Forgot Your Password?
                </Link>
              </div>
              <InputGroup>
                <InputGroupInput
                  id="password"
                  type={isPasswordVisible ? "text" : "password"}
                  autoComplete="current-password"
                  aria-invalid={
                    Boolean(form.formState.errors.password) || undefined
                  }
                  {...form.register("password")}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label={
                      isPasswordVisible ? "Hide Password" : "Show Password"
                    }
                    aria-pressed={isPasswordVisible}
                    onClick={() => {
                      setIsPasswordVisible(
                        (currentlyVisible) => !currentlyVisible
                      )
                    }}
                  >
                    {isPasswordVisible ? <EyeOff /> : <Eye />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldError errors={[form.formState.errors.password]} />
            </Field>
            {authError ? (
              <p className="text-sm text-destructive" role="alert">
                {authError}
              </p>
            ) : null}
            <Field>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Spinner className="mr-2" />
                    Signing in…
                  </>
                ) : (
                  "Login"
                )}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
