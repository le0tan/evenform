import { type ComponentProps, type ReactNode } from "react"
import { ExternalLinkIcon } from "lucide-react"
import { CopyButton } from "@/components/ui/copy-button"
import { IconButton } from "@/components/ui/icon-button"
import { cn } from "@/lib/utils"

type IdentifierProps = Omit<ComponentProps<"span">, "children"> & {
  /** The complete value: copied, opened and announced in full. */
  value: string
  /** Visible text instead of the value, such as host + path for a URL. */
  display?: ReactNode
  /**
   * `end` clips to the available width; `middle` keeps `head` and `tail`
   * characters; `start` keeps the last `tail` characters; `none` wraps.
   */
  truncate?: "end" | "middle" | "start" | "none"
  head?: number
  tail?: number
  mono?: boolean
  copyable?: boolean
  /** Shows an action that opens this address in a new tab. */
  href?: string
  copyLabel?: string
  copiedLabel?: string
  copyErrorLabel?: string
  openLabel?: string
  /** Host clipboard bridge, as for CopyButton. */
  writeText?: ComponentProps<typeof CopyButton>["writeText"]
}

function shorten(value: string, mode: IdentifierProps["truncate"], head: number, tail: number) {
  if (mode === "middle" && value.length > head + tail + 1)
    return `${value.slice(0, head)}…${value.slice(-tail)}`
  if (mode === "start" && value.length > tail + 1) return `…${value.slice(-tail)}`
  return value
}

/**
 * An ID, hash, path or URL that is too long to show in full. Copy and open
 * always use the complete value; their presses do not reach an enclosing
 * clickable row.
 */
function Identifier({
  value,
  display,
  truncate = "end",
  head = 8,
  tail = 6,
  mono = true,
  copyable = true,
  href,
  copyLabel = "Copy value",
  copiedLabel = "Copied",
  copyErrorLabel = "Copy failed. Try again.",
  openLabel = "Open link",
  writeText,
  className,
  ...props
}: IdentifierProps) {
  const visible = display ?? shorten(value, truncate, head, tail)
  const shortened = display !== undefined || visible !== value
  return (
    <span
      {...props}
      data-slot="identifier"
      data-truncate={truncate}
      data-mono={mono ? "" : undefined}
      className={cn("evenform-identifier", className)}
    >
      <span className="evenform-identifier-value" title={value} aria-hidden={shortened || undefined}>
        {visible}
      </span>
      {shortened && <span className="sr-only">{value}</span>}
      {(copyable || href) && (
        <span
          className="evenform-identifier-actions"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {href && (
            <IconButton
              label={openLabel}
              size="icon-xs"
              nativeButton={false}
              render={<a href={href} target="_blank" rel="noopener noreferrer" />}
            >
              <ExternalLinkIcon />
            </IconButton>
          )}
          {copyable && (
            <CopyButton
              value={value}
              writeText={writeText}
              label={copyLabel}
              copiedLabel={copiedLabel}
              errorLabel={copyErrorLabel}
              title={copyLabel}
              size="icon-xs"
              variant="ghost"
            />
          )}
        </span>
      )}
    </span>
  )
}

export { Identifier, type IdentifierProps }
