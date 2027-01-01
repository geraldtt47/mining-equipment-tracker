import type { ReactNode } from "react"
import { AuthMountFade } from "@repo/ui/components/motion/auth-mount-fade"

type AuthPageShellProps = {
  children: ReactNode
}

export function AuthPageShell({ children }: AuthPageShellProps) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url(/images/login-background.jpg)" }}
        aria-hidden
      />
      <div className="absolute inset-0 bg-black/50" aria-hidden />
      <AuthMountFade className="relative z-10 w-full max-w-sm">
        {children}
      </AuthMountFade>
    </div>
  )
}
