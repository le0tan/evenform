import { useId, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type FacetOption = {
  value: string
  label?: ReactNode
  count: number
  disabled?: boolean
}

type FacetListProps = Omit<ComponentProps<"section">, "title" | "onChange"> & {
  /** Visible heading and accessible name of the dimension. */
  title: ReactNode
  /** Short context next to the heading, such as coverage. */
  summary?: ReactNode
  options: FacetOption[]
  /** Denominator for shares; defaults to the sum of counts. */
  total?: number
  selected?: readonly string[]
  /** Makes each value a toggle button. The caller decides how dimensions combine. */
  onSelectedChange?: (selected: string[]) => void
  /** Values shown before "show more". Selected values always stay visible. */
  limit?: number
  headingLevel?: 2 | 3 | 4 | 5 | 6
  formatCount?: (count: number, total: number) => ReactNode
  formatShowMore?: (hidden: number) => string
  showLessLabel?: string
}

const percent = (count: number, total: number) => (total > 0 ? Math.round((count / total) * 100) : 0)

/** Values of one dimension with counts and a share track, optionally used as a filter. */
function FacetList({
  title,
  summary,
  options,
  total,
  selected = [],
  onSelectedChange,
  limit,
  headingLevel = 3,
  formatCount = (count, sum) => `${count.toLocaleString()} · ${percent(count, sum)}%`,
  formatShowMore = (hidden) => `Show ${hidden} more`,
  showLessLabel = "Show less",
  className,
  ...props
}: FacetListProps) {
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const Heading = `h${headingLevel}` as const
  const sum = total ?? options.reduce((value, option) => value + Math.max(0, option.count), 0)
  const capped = limit !== undefined && !expanded && options.length > limit
  const visible = capped
    ? options.filter((option, index) => index < limit || selected.includes(option.value))
    : options
  const hidden = options.length - visible.length
  const toggle = (value: string) =>
    onSelectedChange?.(
      selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]
    )
  return (
    <section
      {...props}
      aria-labelledby={id}
      data-slot="facet-list"
      className={cn("evenform-facet-list", className)}
    >
      <div className="evenform-facet-list-header">
        <Heading id={id}>{title}</Heading>
        {summary && <span className="evenform-facet-list-summary">{summary}</span>}
      </div>
      <ul className="evenform-facet-list-options">
        {visible.map((option) => {
          const share = { "--_share": `${(sum > 0 ? Math.min(1, option.count / sum) : 0) * 100}%` } as CSSProperties
          const content = (
            <>
              <span className="evenform-facet-list-label">{option.label ?? option.value}</span>
              <span className="evenform-facet-list-count">{formatCount(option.count, sum)}</span>
              <span className="evenform-facet-list-share" style={share} aria-hidden="true" />
            </>
          )
          return (
            <li key={option.value}>
              {onSelectedChange ? (
                <button
                  type="button"
                  className="evenform-facet-list-option"
                  aria-pressed={selected.includes(option.value)}
                  disabled={option.disabled}
                  onClick={() => toggle(option.value)}
                >
                  {content}
                </button>
              ) : (
                <span className="evenform-facet-list-option">{content}</span>
              )}
            </li>
          )
        })}
      </ul>
      {limit !== undefined && options.length > limit && (hidden > 0 || expanded) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="evenform-facet-list-more"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? showLessLabel : formatShowMore(hidden)}
        </Button>
      )}
    </section>
  )
}

export { FacetList, type FacetListProps, type FacetOption }
