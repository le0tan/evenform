import { type ComponentProps, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

type IconButtonProps = Omit<ComponentProps<typeof Button>, "aria-label" | "size" | "children"> & {
  /** Accessible name, also shown as the tooltip unless `tooltip` is given. */
  label: string
  /** The icon. */
  children: ReactNode
  tooltip?: ReactNode
  tooltipSide?: ComponentProps<typeof TooltipContent>["side"]
  size?: "icon" | "icon-xs" | "icon-sm" | "icon-lg"
}

/**
 * An icon-only Button whose name is visible on hover and focus. Pass
 * `render={<a href="…" />}` with `nativeButton={false}` for a link.
 */
function IconButton({
  label,
  tooltip = label,
  tooltipSide = "top",
  size = "icon",
  variant = "ghost",
  children,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button {...props} variant={variant} size={size} aria-label={label} />}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>{tooltip}</TooltipContent>
    </Tooltip>
  )
}

export { IconButton, type IconButtonProps }
