import { type ComponentProps, type CSSProperties, type MouseEvent, type ReactNode } from "react"
import { dataColor, seriesColor, type DataColor } from "@/lib/data-color"
import { cn } from "@/lib/utils"

type LegendMarker = "square" | "line" | "dashed"

type LegendItem = {
  value: string
  label: ReactNode
  /** A status tone, a series slot or any CSS colour. Defaults to the series slot of its position. */
  color?: DataColor | (string & {})
  /** Match the mark it explains: squares for areas and bars, lines for line series. */
  marker?: LegendMarker
  /** A short muted value after the label, such as a count or the latest reading. */
  detail?: ReactNode
  /** With onItemPress: false shows the entry as hidden. Its colour stays, so the entity keeps it. */
  active?: boolean
}

type LegendProps = Omit<ComponentProps<"ul">, "children"> & {
  /** Accessible name of the list. */
  label: string
  items: LegendItem[]
  /**
   * Makes entries toggle buttons. The event carries modifier keys, so the
   * product decides whether a press isolates an entry or adds and removes it.
   */
  onItemPress?: (value: string, event: MouseEvent<HTMLButtonElement>) => void
}

/**
 * Keys for colours drawn elsewhere: a chart, a diagram or a set of badges.
 * Pick colours per entity, not per rank, so a key keeps its colour when the
 * order or the visible set changes.
 */
function Legend({ label, items, onItemPress, className, ...props }: LegendProps) {
  return (
    <ul {...props} data-slot="legend" aria-label={label} className={cn("evenform-legend", className)}>
      {items.map((item, index) => {
        const content = (
          <>
            <span
              className="evenform-legend-marker"
              data-marker={item.marker ?? "square"}
              style={{ "--_legend-color": dataColor(item.color ?? seriesColor(index)) } as CSSProperties}
              aria-hidden="true"
            />
            <span className="evenform-legend-label">{item.label}</span>
            {item.detail != null && item.detail !== false && <span className="evenform-legend-detail">{item.detail}</span>}
          </>
        )
        return (
          <li key={item.value} data-inactive={item.active === false ? "" : undefined}>
            {onItemPress ? (
              <button type="button" aria-pressed={item.active !== false} onClick={(event) => onItemPress(item.value, event)}>
                {content}
              </button>
            ) : (
              <span>{content}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export { Legend, type LegendProps, type LegendItem, type LegendMarker }
