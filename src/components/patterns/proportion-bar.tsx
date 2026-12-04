import { type ComponentProps, type CSSProperties, type ReactNode } from "react"
import { type StatusTone } from "@/components/ui/status-dot"
import { cn } from "@/lib/utils"

type ProportionColor =
  | StatusTone
  | "series-1" | "series-2" | "series-3" | "series-4"
  | "series-5" | "series-6" | "series-7" | "series-8"

type ProportionSegment = {
  value: string
  label: string
  count: number
  /** Status tones carry meaning; series colours are categorical. Defaults to series by position. */
  color?: ProportionColor
  /** False keeps the entry in the legend without making it a filter (e.g. unfinished work). */
  selectable?: boolean
}

type ProportionBarProps = Omit<ComponentProps<"div">, "children" | "onChange"> & {
  /** Accessible name of the bar and its legend. */
  label: string
  segments: ProportionSegment[]
  /** Denominator for percentages; defaults to the sum of counts. */
  total?: number
  selected?: string | null
  /** Makes legend entries toggle buttons; pressing the selected one clears it. */
  onSelectedChange?: (value: string | null) => void
  legend?: boolean
  formatCount?: (count: number, total: number) => ReactNode
}

const colorVar: Record<ProportionColor, string> = {
  success: "var(--ds-success)",
  info: "var(--ds-info)",
  warning: "var(--ds-warning)",
  destructive: "var(--destructive)",
  neutral: "var(--ds-neutral-mark)",
  "neutral-subtle": "var(--ds-neutral-mark-subtle)",
  "series-1": "var(--ds-chart-series-1)",
  "series-2": "var(--ds-chart-series-2)",
  "series-3": "var(--ds-chart-series-3)",
  "series-4": "var(--ds-chart-series-4)",
  "series-5": "var(--ds-chart-series-5)",
  "series-6": "var(--ds-chart-series-6)",
  "series-7": "var(--ds-chart-series-7)",
  "series-8": "var(--ds-chart-series-8)",
}

const percent = (count: number, total: number) => (total > 0 ? Math.round((count / total) * 100) : 0)

/**
 * One stacked bar of parts of a whole with an exact legend. Segments keep
 * their true width; the legend carries names, numbers and selection.
 */
function ProportionBar({
  label,
  segments,
  total,
  selected = null,
  onSelectedChange,
  legend = true,
  formatCount = (count, sum) => `${count.toLocaleString()} · ${percent(count, sum)}%`,
  className,
  ...props
}: ProportionBarProps) {
  const sum = total ?? segments.reduce((value, segment) => value + Math.max(0, segment.count), 0)
  const colored = segments.map((segment, index) => ({
    ...segment,
    css: colorVar[segment.color ?? (`series-${(index % 8) + 1}` as ProportionColor)],
  }))
  const toggle = (value: string) => onSelectedChange?.(selected === value ? null : value)
  const summary = `${label}: ${segments.map((segment) => `${segment.label} ${segment.count}`).join(", ")}`
  return (
    <div
      {...props}
      data-slot="proportion-bar"
      data-filtering={selected ? "" : undefined}
      className={cn("evenform-proportion-bar", className)}
    >
      <div className="evenform-proportion-bar-track" role="img" aria-label={summary}>
        {colored
          .filter((segment) => segment.count > 0)
          .map((segment) => {
            const selectable = onSelectedChange && segment.selectable !== false
            return (
              <span
                key={segment.value}
                className="evenform-proportion-bar-segment"
                data-selected={selected === segment.value ? "" : undefined}
                data-interactive={selectable ? "" : undefined}
                style={{ flexGrow: segment.count, "--_segment-color": segment.css } as CSSProperties}
                title={`${segment.label} ${formatText(formatCount(segment.count, sum))}`}
                onClick={selectable ? () => toggle(segment.value) : undefined}
              />
            )
          })}
      </div>
      {legend && (
        <ul className="evenform-proportion-bar-legend" aria-label={label}>
          {colored.map((segment) => {
            const content = (
              <>
                <span
                  className="evenform-proportion-bar-swatch"
                  style={{ "--_segment-color": segment.css } as CSSProperties}
                  aria-hidden="true"
                />
                <span className="evenform-proportion-bar-label">{segment.label}</span>
                <span className="evenform-proportion-bar-count">{formatCount(segment.count, sum)}</span>
              </>
            )
            return (
              <li key={segment.value}>
                {onSelectedChange && segment.selectable !== false ? (
                  <button
                    type="button"
                    aria-pressed={selected === segment.value}
                    onClick={() => toggle(segment.value)}
                  >
                    {content}
                  </button>
                ) : (
                  <span>{content}</span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function formatText(node: ReactNode) {
  return typeof node === "string" || typeof node === "number" ? String(node) : ""
}

export { ProportionBar, type ProportionBarProps, type ProportionSegment, type ProportionColor }
