// JSON helpers for displaying payloads. Values are for reading, not arithmetic.

export type JsonParseResult = { ok: true; value: unknown } | { ok: false }

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER)
// A string literal (left as is) or a number literal (checked for precision loss).
const STRING_OR_NUMBER = /"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g
// NUL never appears unescaped in valid JSON, so this prefix cannot collide with data.
const MARK = "\u0000evenform-int:"

/**
 * Parses JSON text. Integers outside the double-precision safe range (int64 IDs,
 * nanosecond timestamps) become `bigint` instead of being silently rounded.
 */
export function parseJson(text: string): JsonParseResult {
  const marked = text.replace(STRING_OR_NUMBER, (token) => {
    if (token.startsWith('"') || /[.eE]/.test(token)) return token
    try {
      const value = BigInt(token)
      return value > MAX_SAFE || value < -MAX_SAFE ? `"\\u0000evenform-int:${token}"` : token
    } catch {
      return token
    }
  })
  try {
    return {
      ok: true,
      value: JSON.parse(marked, (_key, value) =>
        typeof value === "string" && value.startsWith(MARK) ? BigInt(value.slice(MARK.length)) : value
      ),
    }
  } catch {
    return { ok: false }
  }
}

/** Parses text that looks like a JSON object or array; anything else is not treated as JSON. */
export function parseJsonDocument(text: string | null | undefined): JsonParseResult {
  const trimmed = text?.trim()
  if (!trimmed || !/^[[{]/.test(trimmed)) return { ok: false }
  return parseJson(trimmed)
}

/** Pretty JSON that keeps `bigint` values as bare number literals. */
export function stringifyJson(value: unknown, indent = 2): string {
  const out = JSON.stringify(
    value,
    (_key, item) => (typeof item === "bigint" ? `${MARK}${item}` : item),
    indent
  )
  return (out ?? String(value)).replace(/"\\u0000evenform-int:(-?\d+)"/g, "$1")
}

export type JsonTokenKind = "key" | "string" | "number" | "literal" | "punctuation"
export type JsonToken = { text: string; kind?: JsonTokenKind }

const TOKEN =
  /("(?:\\u[a-fA-F0-9]{4}|\\.|[^\\"])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\],]/g

/** Splits JSON text into display tokens. Invalid input still tokenizes; nothing is evaluated. */
export function tokenizeJson(text: string): JsonToken[] {
  const tokens: JsonToken[] = []
  let last = 0
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0
    if (index > last) tokens.push({ text: text.slice(last, index) })
    const [value, string, colon] = match
    if (string !== undefined && colon !== undefined) {
      tokens.push({ text: string, kind: "key" }, { text: colon, kind: "punctuation" })
    } else if (string !== undefined) tokens.push({ text: value, kind: "string" })
    else if (/^[{}[\],]$/.test(value)) tokens.push({ text: value, kind: "punctuation" })
    else if (/^[tfn]/.test(value)) tokens.push({ text: value, kind: "literal" })
    else tokens.push({ text: value, kind: "number" })
    last = index + value.length
  }
  if (last < text.length) tokens.push({ text: text.slice(last) })
  return tokens
}
