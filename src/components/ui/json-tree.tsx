import { useState, type ComponentProps, type ReactNode } from "react"
import { ChevronRightIcon, ChevronsDownUpIcon, ChevronsUpDownIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CopyButton } from "@/components/ui/copy-button"
import { stringifyJson } from "@/lib/json"
import { cn } from "@/lib/utils"

type JsonTreeProps = Omit<ComponentProps<"div">, "children"> & {
  /** Parsed data. Use `parseJson` / `parseJsonDocument` from `@/lib/json` for text. */
  value: unknown
  /** Accessible name of the scrollable tree region. */
  label: string
  /** Levels expanded initially; 0 shows only the root summary. */
  defaultExpandDepth?: number
  /** Children rendered per object or array before a "show more" button. */
  pageSize?: number
  toolbar?: boolean
  copyable?: boolean
  expandAllLabel?: string
  collapseAllLabel?: string
  copyLabel?: string
  formatSize?: (count: number, kind: "object" | "array") => string
  formatShowMore?: (count: number) => string
}

type Expansion = { depth: number; overrides: ReadonlyMap<string, boolean> }

const isBranch = (value: unknown): value is Record<string, unknown> | unknown[] =>
  value !== null && typeof value === "object"

/** Read-only, collapsible JSON with syntax colours, expand/collapse all and copy. */
function JsonTree({
  value,
  label,
  defaultExpandDepth = 1,
  pageSize = 100,
  toolbar = true,
  copyable = true,
  expandAllLabel = "Expand all",
  collapseAllLabel = "Collapse all",
  copyLabel = "Copy JSON",
  formatSize = (count, kind) =>
    kind === "array" ? `${count} ${count === 1 ? "item" : "items"}` : `${count} ${count === 1 ? "key" : "keys"}`,
  formatShowMore = (count) => `Show ${count} more`,
  className,
  ...props
}: JsonTreeProps) {
  const [expansion, setExpansion] = useState<Expansion>({
    depth: defaultExpandDepth,
    overrides: new Map(),
  })
  const [shown, setShown] = useState<ReadonlyMap<string, number>>(new Map())
  const isOpen = (path: string, depth: number) =>
    expansion.overrides.get(path) ?? depth < expansion.depth
  const toggle = (path: string, depth: number) =>
    setExpansion((current) => ({
      ...current,
      overrides: new Map(current.overrides).set(path, !isOpen(path, depth)),
    }))

  function renderNode(name: ReactNode, item: unknown, path: string, depth: number): ReactNode {
    if (!isBranch(item) || Object.keys(item).length === 0) {
      return (
        <li key={path} className="evenform-json-tree-leaf">
          {name}
          <JsonValue value={item} />
        </li>
      )
    }
    const array = Array.isArray(item)
    const entries: [string | number, unknown][] = array
      ? item.map((child, index) => [index, child])
      : Object.entries(item)
    const open = isOpen(path, depth)
    const limit = shown.get(path) ?? pageSize
    return (
      <li key={path} className="evenform-json-tree-branch">
        <button
          type="button"
          className="evenform-json-tree-toggle"
          aria-expanded={open}
          onClick={() => toggle(path, depth)}
        >
          <ChevronRightIcon aria-hidden="true" />
          {name}
          <span className="evenform-syntax-punctuation">{array ? "[ ]" : "{ }"}</span>
          <span className="evenform-json-tree-size">
            {formatSize(entries.length, array ? "array" : "object")}
          </span>
        </button>
        {open && (
          <ul className="evenform-json-tree-list">
            {entries.slice(0, limit).map(([key, child]) =>
              renderNode(<JsonKey name={key} />, child, `${path}/${String(key)}`, depth + 1)
            )}
            {entries.length > limit && (
              <li>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    setShown((current) => new Map(current).set(path, limit + pageSize))
                  }
                >
                  {formatShowMore(Math.min(pageSize, entries.length - limit))}
                </Button>
              </li>
            )}
          </ul>
        )}
      </li>
    )
  }

  return (
    <div {...props} data-slot="json-tree" className={cn("evenform-json-tree", className)}>
      {(toolbar || copyable) && (
        <div className="evenform-json-tree-toolbar">
          {toolbar && isBranch(value) && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setExpansion({ depth: Infinity, overrides: new Map() })}
              >
                <ChevronsUpDownIcon aria-hidden="true" />
                {expandAllLabel}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setExpansion({ depth: 1, overrides: new Map() })}
              >
                <ChevronsDownUpIcon aria-hidden="true" />
                {collapseAllLabel}
              </Button>
            </>
          )}
          {copyable && (
            <CopyButton
              className="evenform-json-tree-copy"
              value={() => stringifyJson(value)}
              label={copyLabel}
              size="sm"
              variant="ghost"
            />
          )}
        </div>
      )}
      <div className="evenform-json-tree-body" role="region" aria-label={label} tabIndex={0}>
        <ul className="evenform-json-tree-list">{renderNode(null, value, "", 0)}</ul>
      </div>
    </div>
  )
}

function JsonKey({ name }: { name: string | number }) {
  return (
    <span className="evenform-json-tree-key">
      <span className={typeof name === "number" ? "evenform-json-tree-index" : "evenform-syntax-key"}>
        {typeof name === "number" ? name : JSON.stringify(name)}
      </span>
      <span className="evenform-syntax-punctuation">: </span>
    </span>
  )
}

function JsonValue({ value }: { value: unknown }) {
  if (typeof value === "string")
    return <span className="evenform-syntax-string">{JSON.stringify(value)}</span>
  if (typeof value === "number" || typeof value === "bigint")
    return <span className="evenform-syntax-number">{String(value)}</span>
  if (Array.isArray(value)) return <span className="evenform-syntax-punctuation">[]</span>
  if (value !== null && typeof value === "object")
    return <span className="evenform-syntax-punctuation">{"{}"}</span>
  return <span className="evenform-syntax-literal">{String(value)}</span>
}

export { JsonTree, type JsonTreeProps }
