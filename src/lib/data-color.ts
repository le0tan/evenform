import { type StatusTone } from "@/components/ui/status-dot"

/** Status tones carry meaning; series colours are categorical chart slots. */
export type DataColor =
  | StatusTone
  | "series-1" | "series-2" | "series-3" | "series-4"
  | "series-5" | "series-6" | "series-7" | "series-8"

const dataColorVar: Record<DataColor, string> = {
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

/** The series slot for a position, repeating after eight. */
export const seriesColor = (index: number) => `series-${(index % 8) + 1}` as DataColor

/**
 * CSS for a named data colour. Any other string is passed through, so a product
 * can use its own token (`var(--pipeline-core)`) for a domain-specific key.
 */
export function dataColor(color: DataColor | (string & {})) {
  return dataColorVar[color as DataColor] ?? color
}
