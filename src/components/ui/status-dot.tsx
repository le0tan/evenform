import { type ComponentProps } from "react"
import { cn } from "@/lib/utils"

type StatusTone = "success" | "info" | "warning" | "destructive" | "neutral" | "neutral-subtle"

type StatusDotProps = ComponentProps<"span"> & {
  tone?: StatusTone
  /** Marks work in progress. The pulse stops under reduced motion; the label still carries the state. */
  pulse?: boolean
}

/**
 * A status mark with its text label. Without children the dot is decorative:
 * put the status text next to it, for example inside a Badge.
 */
function StatusDot({ tone = "neutral", pulse = false, className, children, ...props }: StatusDotProps) {
  return (
    <span
      {...props}
      data-slot="status-dot"
      data-tone={tone}
      data-pulse={pulse ? "" : undefined}
      className={cn("evenform-status-dot", className)}
    >
      <span className="evenform-status-dot-mark" aria-hidden="true" />
      {children}
    </span>
  )
}

export { StatusDot, type StatusDotProps, type StatusTone }
