import type { ComponentProps } from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { Button, buttonVariants } from "@repo/ui/components/button"
import { cn } from "@repo/ui/lib/utils"

type LinkButtonProps = ComponentProps<typeof Link> &
  Pick<ComponentProps<typeof Button>, "variant" | "size"> & {
    showNavIcon?: boolean
  }

export function LinkButton({
  variant,
  size,
  className,
  showNavIcon = true,
  children,
  ...linkProps
}: LinkButtonProps) {
  return (
    <Link className={cn(buttonVariants({ variant, size }), className)} {...linkProps}>
      {children}
      {showNavIcon ? (
        <ArrowUpRight aria-hidden className="ml-auto size-3.5 shrink-0" />
      ) : null}
    </Link>
  )
}
