import { useId, type ComponentProps, type ReactNode } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

type PaginationBarProps = Omit<
  ComponentProps<"nav">,
  "children" | "onChange"
> & {
  /** Current page, starting at 1. Out-of-range values are clamped for display. */
  page: number
  /** Rows per page. `Infinity` shows every row on one page. */
  pageSize: number
  /** Total row count. Leave undefined when it is unknown (cursor or streamed data). */
  total?: number
  /** Explicit page count; -1 means unknown. Derived from `total` when omitted. */
  pageCount?: number
  /** Whether a later page exists when the page count is unknown. */
  hasNextPage?: boolean
  onPageChange: (page: number) => void
  /** Omit to hide the page-size select. */
  onPageSizeChange?: (pageSize: number) => void
  pageSizes?: number[]
  disabled?: boolean
  pageSizeLabel?: string
  allRowsLabel?: string
  previousLabel?: string
  nextLabel?: string
  formatPageSize?: (pageSize: number) => ReactNode
  /** Range summary such as "21–40 of 132"; only shown when `total` is known. */
  formatRange?: (start: number, end: number, total: number) => ReactNode
  formatPage?: (page: number, pageCount: number) => ReactNode
}

const defaultRange = (start: number, end: number, total: number) =>
  total === 0
    ? "No results"
    : `${start.toLocaleString()}–${end.toLocaleString()} of ${total.toLocaleString()}`
const defaultPage = (page: number, pageCount: number) =>
  pageCount < 0
    ? `Page ${page}`
    : pageCount === 0
      ? "No pages"
      : `Page ${page} of ${pageCount}`

/**
 * Range summary, page size and previous/next for any list or table. The caller
 * owns the rows, the page state and whether it lives in the URL.
 */
function PaginationBar({
  page,
  pageSize,
  total,
  pageCount,
  hasNextPage,
  onPageChange,
  onPageSizeChange,
  pageSizes = [10, 20, 50],
  disabled = false,
  pageSizeLabel = "Rows per page",
  allRowsLabel = "All rows",
  previousLabel = "Previous page",
  nextLabel = "Next page",
  formatPageSize,
  formatRange = defaultRange,
  formatPage = defaultPage,
  className,
  ...props
}: PaginationBarProps) {
  const pageSizeId = useId()
  const size = pageSize > 0 ? pageSize : Infinity
  const known = total !== undefined && Number.isFinite(total) && total >= 0
  const count =
    pageCount ??
    (known
      ? total === 0
        ? 0
        : Number.isFinite(size)
          ? Math.ceil(total / size)
          : 1
      : -1)
  const current = Math.max(1, Math.trunc(Number.isFinite(page) ? page : 1))
  const shown = count > 0 ? Math.min(current, count) : current
  const canPrevious = shown > 1
  const canNext = count < 0 ? (hasNextPage ?? true) : shown < count
  const start =
    known && total > 0 && Number.isFinite(size)
      ? (shown - 1) * size + 1
      : known && total > 0
        ? 1
        : 0
  const end = known
    ? Number.isFinite(size)
      ? Math.min(total, shown * size)
      : total
    : 0
  const sizes = [...new Set([...pageSizes, pageSize])].filter(
    (value) => value > 0 && (Number.isFinite(value) || value === Infinity)
  )
  const sizeText = (value: number) =>
    value === Infinity
      ? allRowsLabel
      : (formatPageSize?.(value) ?? value.toLocaleString())
  return (
    <nav
      aria-label="Pagination"
      {...props}
      data-slot="pagination-bar"
      className={cn("evenform-pagination-bar", className)}
    >
      {known && (
        <span className="evenform-pagination-bar-range">
          {formatRange(start, end, total)}
        </span>
      )}
      <div className="evenform-pagination-bar-controls">
        {onPageSizeChange && (
          <div className="evenform-pagination-bar-size">
            <Label htmlFor={pageSizeId}>{pageSizeLabel}</Label>
            <Select
              value={String(pageSize)}
              disabled={disabled}
              onValueChange={(value) => {
                if (value !== null) onPageSizeChange(Number(value))
              }}
            >
              <SelectTrigger id={pageSizeId} size="sm">
                <SelectValue>{sizeText(size)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {sizes.map((value) => (
                  <SelectItem key={value} value={String(value)}>
                    {sizeText(value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="evenform-pagination-bar-nav">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={previousLabel}
            disabled={disabled || !canPrevious}
            onClick={() => onPageChange(shown - 1)}
          >
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <span className="evenform-pagination-bar-status" aria-live="polite">
            {formatPage(shown, count)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={nextLabel}
            disabled={disabled || !canNext}
            onClick={() => onPageChange(shown + 1)}
          >
            <ChevronRightIcon aria-hidden="true" />
          </Button>
        </div>
      </div>
    </nav>
  )
}

export { PaginationBar, type PaginationBarProps }
