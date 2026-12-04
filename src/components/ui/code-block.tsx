import { useId, useMemo, type ComponentProps, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { tokenizeJson } from "@/lib/json"
import { CopyButton } from "@/components/ui/copy-button"

/** Above this size JSON renders as plain text unless `highlight` is forced on. */
const AUTO_HIGHLIGHT_LIMIT = 50_000

type CodeBlockProps = Omit<ComponentProps<"figure">, "children"> & {
  code: string
  language?: string
  filename?: string
  caption?: ReactNode
  copyable?: boolean
  copyLabel?: string
  codeProps?: ComponentProps<"code">
  /** Token colours for `language="json"`. Defaults to on for payloads up to 50,000 characters. */
  highlight?: boolean
}

function CodeBlock({
  code,
  language,
  filename,
  caption,
  copyable = true,
  copyLabel = "Copy code",
  codeProps,
  highlight,
  className,
  ...props
}: CodeBlockProps) {
  const id = useId()
  const json = language?.toLowerCase() === "json"
  const tokens = useMemo(
    () =>
      json && (highlight ?? code.length <= AUTO_HIGHLIGHT_LIMIT)
        ? tokenizeJson(code)
        : null,
    [json, highlight, code]
  )
  const hasCaption = !!(filename || language || caption)
  return (
    <figure
      data-slot="code-block"
      className={cn("evenform-code-block", className)}
      {...props}
    >
      {(hasCaption || copyable) && (
        <figcaption className="evenform-code-block-header">
          {hasCaption && (
            <span id={id}>
              {caption ?? filename ?? language}
              {filename && language && (
                <span className="evenform-code-language">{language}</span>
              )}
            </span>
          )}
          {copyable && (
            <CopyButton
              value={code}
              label={copyLabel}
              size="sm"
              variant="ghost"
            />
          )}
        </figcaption>
      )}
      <pre
        tabIndex={0}
        aria-labelledby={hasCaption ? id : undefined}
        aria-label={!hasCaption ? "Code sample" : undefined}
      >
        <code
          {...codeProps}
          className={cn(
            language && `language-${language}`,
            codeProps?.className
          )}
        >
          {tokens
            ? tokens.map((token, index) =>
                token.kind ? (
                  <span key={index} className={`evenform-syntax-${token.kind}`}>
                    {token.text}
                  </span>
                ) : (
                  token.text
                )
              )
            : code}
        </code>
      </pre>
    </figure>
  )
}

export { CodeBlock, type CodeBlockProps }
