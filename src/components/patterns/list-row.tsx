import { type ReactNode } from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { ChevronRightIcon } from "lucide-react"
import { type StatusTone } from "@/components/ui/status-dot"
import { cn } from "@/lib/utils"

type ListRowProps = Omit<useRender.ComponentProps<"button">, "title"> & {
  title: ReactNode
  description?: ReactNode
  /** Icon, thumbnail or avatar before the text. */
  leading?: ReactNode
  /** Short non-interactive content after the text, such as a Badge or time. */
  trailing?: ReactNode
  /** Shows the row's current choice: `aria-pressed` on a button, `aria-current` on a link. */
  selected?: boolean
  /** A coloured edge for the record's status; pair it with a visible status text. */
  tone?: StatusTone
  /** Shows that the row opens something. */
  chevron?: boolean
}

/**
 * A whole-row button (or link via `render`) in a list of records: master lists,
 * navigation lists and entries that open a dialog or sheet. Keep other controls
 * outside the row; nested interactive content is invalid inside a button.
 */
function ListRow({
  title,
  description,
  leading,
  trailing,
  selected,
  tone,
  chevron = false,
  className,
  render,
  ...props
}: ListRowProps) {
  const link = render !== undefined
  return useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">(
      {
        type: link ? undefined : "button",
        "aria-pressed": !link && selected !== undefined ? selected : undefined,
        "aria-current": link && selected ? "page" : undefined,
        className: cn("evenform-list-row", className),
        children: (
          <>
            {leading && <span className="evenform-list-row-leading">{leading}</span>}
            <span className="evenform-list-row-text">
              <span className="evenform-list-row-title">{title}</span>
              {description && <span className="evenform-list-row-description">{description}</span>}
            </span>
            {trailing && <span className="evenform-list-row-trailing">{trailing}</span>}
            {chevron && <ChevronRightIcon className="evenform-list-row-chevron" aria-hidden="true" />}
          </>
        ),
      },
      props
    ),
    state: { slot: "list-row", tone, selected: selected === true },
  })
}

export { ListRow, type ListRowProps }
