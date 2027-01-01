import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { Breadcrumb } from "@repo/ui/components/breadcrumb"
import { Button } from "@repo/ui/components/button"
import { cn } from "@repo/ui/lib/utils"

type PageBackBreadcrumbsProps = {
  backTo: string
  backLabel?: string
  children: ReactNode
  className?: string
}

export function PageBackBreadcrumbs({
  backTo,
  backLabel = "Back",
  children,
  className,
}: PageBackBreadcrumbsProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-2.5 gap-y-2 sm:gap-x-3",
        className
      )}
    >
      <Button
        asChild
        className="-ml-2 shrink-0 text-muted-foreground hover:text-foreground motion-reduce:transition-none"
        size="sm"
        variant="outline"
      >
        <Link to={backTo}>
          <ArrowLeft aria-hidden="true" />
          {backLabel}
        </Link>
      </Button>

      <span
        aria-hidden="true"
        className="text-sm text-muted-foreground/70 select-none"
      >
        |
      </span>

      <Breadcrumb className="min-w-0 flex-1">{children}</Breadcrumb>
    </div>
  )
}
