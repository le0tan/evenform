import { useEffect, useRef, useState } from "react"
import type { ISpec, ITheme, IVChart } from "@visactor/vchart"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { prefersReducedMotion } from "@/lib/motion"
import "./evenform-chart.css"

/** Resolve CSS at the chart's actual location, including local token overrides.
 * Canvas colors are converted to sRGB for VRender's color utilities. */
type ChartPalette = "categorical" | "sequential" | "change"
function readTheme(element: HTMLElement, mode: ChartPalette): ITheme {
  const probe = document.createElement("span")
  probe.style.cssText = "position:absolute;visibility:hidden;font-size:var(--ds-text-caption);border-radius:var(--radius);border:var(--_chart-bar-separator-width) solid transparent;"
  element.append(probe)
  const style = getComputedStyle(probe)
  const fontSize = parseFloat(style.fontSize)
  const fontFamily = style.fontFamily
  const radius = parseFloat(style.borderRadius)
  const barSeparatorWidth = parseFloat(style.borderTopWidth)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  const color = (token: string) => {
    // Connect a fully styled probe for each color. Reusing a mutated probe can
    // return a stale inherited color during chart initialization/theme updates.
    const colorProbe = document.createElement("span")
    colorProbe.style.position = "absolute"
    colorProbe.style.visibility = "hidden"
    colorProbe.style.color = token.startsWith("--") ? `var(${token})` : token
    element.append(colorProbe)
    const resolvedColor = getComputedStyle(colorProbe).color
    colorProbe.remove()
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = resolvedColor
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return `rgba(${r},${g},${b},${a / 255})`
  }
  const foreground = color("--foreground")
  const muted = color("--muted-foreground")
  const border = color("--border")
  const surface = color("--popover")
  const barSeparatorColor = color("--_chart-bar-separator-color")
  const palette = mode === "change"
    ? ["total", "increase", "decrease"].map((name) => color(`--ds-chart-change-${name}`))
    : Array.from({ length: mode === "sequential" ? 5 : 8 }, (_, index) => color(`--ds-chart-${mode === "sequential" ? "sequential" : "series"}-${index + 1}`))
  const onFill = color("--ds-chart-label-on-fill")
  probe.style.boxShadow = "var(--ds-chart-tooltip-shadow, var(--ds-shadow-overlay))"
  const shadowCss = getComputedStyle(probe).boxShadow
  // VChart accepts one shadow. Use the outermost (last) CSS layer instead of
  // maintaining a separate set of numeric design defaults in JavaScript.
  const outerShadow = shadowCss.split(/,(?![^(]*\))/).at(-1) ?? "none"
  const offsets = [...outerShadow.matchAll(/(-?[\d.]+)px/g)].map(match => Number(match[1]))
  const shadow = offsets.length >= 3 && !outerShadow.includes("inset")
    ? { x: offsets[0], y: offsets[1], blur: offsets[2], spread: offsets[3] ?? 0, color: color(outerShadow.replace(/-?[\d.]+px/g, "").trim()) }
    : { x: 0, y: 0, blur: 0, spread: 0, color: "transparent" }
  probe.remove()
  return {
    name: "evenform",
    type: document.documentElement.classList.contains("dark") ? "dark" : "light",
    background: "transparent",
    padding: 0,
    fontFamily,
    colorScheme: { default: palette },
    mark: { text: { style: { fill: foreground, fontFamily, fontSize } } },
    series: {
      line: { line: { style: { lineWidth: 2 } }, point: { visible: false } },
      bar: { barMaxWidth: 28, bar: { style: { cornerRadius: [3, 3, 0, 0], stroke: barSeparatorColor, lineWidth: barSeparatorWidth } } },
      pie: { pie: { style: { cornerRadius: 2 } } },
      treemap: { label: { style: { fill: onFill, fontSize, fontFamily } }, nonLeafLabel: { style: { fill: foreground, fontSize, fontFamily } } },
      sunburst: { label: { style: { fill: onFill, fontSize, fontFamily } } },
      waterfall: { seriesFieldName: { total: "total", increase: "increase", decrease: "decrease" }, leaderLine: { style: { stroke: muted } }, stackLabel: { style: { fill: foreground, fontSize, fontFamily } } },
    },
    component: {
      axis: {
        label: { style: { fill: muted, fontSize, fontFamily }, space: 10 },
        grid: { style: { stroke: border, lineDash: [3, 4] } },
        domainLine: { visible: false },
        tick: { visible: false },
        title: { visible: false },
      },
      legend: { item: { label: { style: { fill: muted, fontSize, fontFamily } } } },
      tooltip: {
        panel: { backgroundColor: surface, border: { color: border, width: 1, radius }, shadow },
        titleLabel: { fill: foreground, fontSize, fontFamily },
        keyLabel: { fill: muted, fontSize, fontFamily },
        valueLabel: { fill: foreground, fontSize, fontFamily },
      },
    },
  }
}

export type EvenformChartProps = {
  spec: ISpec
  label: string
  description: string
  className?: string
  palette?: ChartPalette
  loadingLabel?: string
  errorLabel?: string
  retryLabel?: string
  /**
   * Receives the VChart instance after its first render, and null just before
   * it is released (unmount, retry or palette change). Use it to listen to chart
   * events or coordinate several charts; keep `spec` the source of what is drawn.
   */
  onChart?: (chart: IVChart | null) => void
}

type TooltipSpec = { tooltip?: { lockAfterClick?: boolean } }

const rootAttributes = ["class", "style", "data-density", "data-palette", "data-elevation", "data-control-size", "data-motion"]
const ancestorAttributes = ["class", "style", "data-motion"]
// Dialogs, drawers and menus lock page scrolling with these inline styles on <html> and <body>.
// They cannot change a chart's theme, and the ResizeObserver covers any change of size.
const scrollLockStyles = /^(overflow|scrollbar-gutter|scroll-behavior|position|width|height|box-sizing)/

/** The observed attributes that can change how a chart looks. */
function appearanceOf(element: HTMLElement, attributes: string[]) {
  return attributes.map((name) => name === "style"
    ? Array.from(element.style).filter((property) => !scrollLockStyles.test(property))
        .map((property) => `${property}:${element.style.getPropertyValue(property)}`).join(";")
    : element.getAttribute(name)).join("|")
}

/** VChart owns rendering and pointer interactions; React owns its lifecycle.
 * The caller owns data, legends, filters, and an accessible table alternative.
 * A spec with `tooltip.lockAfterClick` keeps its pinned step across updates. */
export function EvenformChart({ spec, label, description, className, palette = "categorical", loadingLabel = "Loading chart…", errorLabel = "Unable to render this chart.", retryLabel = "Try again", onChart }: EvenformChartProps) {
  const container = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [attempt, setAttempt] = useState(0)
  // The chart lives across spec changes: new data updates it in place instead of
  // releasing and recreating the canvas, which would flash the loading state.
  const specRef = useRef(spec)
  const syncRef = useRef<(() => void) | null>(null)
  const onChartRef = useRef(onChart)
  useEffect(() => { onChartRef.current = onChart })

  useEffect(() => {
    specRef.current = spec
    syncRef.current?.()
  }, [spec])

  useEffect(() => {
    const host = container.current!
    let disposed = false
    let chart: import("@visactor/vchart").default | undefined
    let frame = 0
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const root = document.documentElement
    const fail = () => { if (!disposed) setStatus("error") }
    // VChart keeps a click lock across updateSpec but not the tooltip it showed
    // (it disappears or keeps old values), so the pinned step is shown again.
    let pinned: string | number | null = null
    let restoring = false
    const lockable = () => Boolean((specRef.current as TooltipSpec).tooltip?.lockAfterClick)
    const restorePin = () => {
      if (!chart || pinned == null) return
      if (!lockable()) { pinned = null; return }
      restoring = true
      try { chart.setDimensionIndex(pinned, { tooltip: true, crosshair: true }) } finally { restoring = false }
    }
    // Reading the theme resolves every color in the page, which costs more than drawing the chart.
    // New data keeps the theme; only a change of appearance or size reads it again.
    let theme: ITheme | undefined
    const themedSpec = () => {
      theme ??= readTheme(host, palette)
      const spec = specRef.current
      return { ...spec, ...(prefersReducedMotion(host) ? { animation: false } : {}), theme, ...(spec.color && !Array.isArray(spec.color) ? { color: { ...spec.color, range: theme.colorScheme!.default as string[] } } : {}) }
    }
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!chart || disposed) return
        try {
          chart.updateSpecSync(themedSpec())
          chart.resize(host.clientWidth, host.clientHeight)
          restorePin()
        } catch { fail() }
      })
    }
    const sync = () => {
      theme = undefined
      update()
    }
    syncRef.current = update
    reducedMotion.addEventListener("change", sync)
    const resize = new ResizeObserver(sync)
    resize.observe(host)
    // Redrawing every chart is slow enough to freeze a phone, so only a change of appearance counts.
    const appearances = new Map<Node, string>()
    const preferences = new MutationObserver((records) => {
      let changed = false
      for (const target of new Set(records.map((record) => record.target as HTMLElement))) {
        const appearance = appearanceOf(target, target === root ? rootAttributes : ancestorAttributes)
        if (appearance === appearances.get(target)) continue
        appearances.set(target, appearance)
        changed = true
      }
      if (changed) sync()
    })
    const observe = (element: HTMLElement, attributes: string[]) => {
      appearances.set(element, appearanceOf(element, attributes))
      preferences.observe(element, { attributes: true, attributeFilter: attributes })
    }
    observe(root, rootAttributes)
    // Observe ancestor attributes without watching VChart's own DOM mutations.
    for (let ancestor: HTMLElement | null = host; ancestor && ancestor !== root; ancestor = ancestor.parentElement) {
      observe(ancestor, ancestorAttributes)
    }
    void import("./vchart-runtime").then(async ({ default: VChart }) => {
      await document.fonts.ready
      if (disposed) return
      try {
        chart = new VChart(themedSpec(), { dom: host, autoFit: true, onError: fail })
        // Each click on the plot toggles the lock, as VChart's lockAfterClick does.
        chart.on("dimensionClick", (params) => {
          if (restoring || !lockable()) return
          const value = (params as { dimensionInfo?: Array<{ value?: string | number }> }).dimensionInfo?.[0]?.value
          pinned = pinned == null && value != null ? value : null
        })
        chart.renderSync()
        setStatus("ready")
        onChartRef.current?.(chart)
      } catch { fail() }
    }).catch(fail)
    return () => {
      disposed = true
      syncRef.current = null
      reducedMotion.removeEventListener("change", sync)
      resize.disconnect()
      preferences.disconnect()
      cancelAnimationFrame(frame)
      if (chart) onChartRef.current?.(null)
      chart?.release()
    }
  }, [attempt, palette])

  return <div className={cn("evenform-chart", className)}>
    <div ref={container} className="evenform-chart-canvas" role="img" aria-label={`${label}. ${description}`} aria-busy={status === "loading"} />
    {status === "loading" && <output className="evenform-chart-message">{loadingLabel}</output>}
    {status === "error" && <div className="evenform-chart-message" role="alert"><p>{errorLabel}</p><Button variant="outline" size="sm" onClick={() => { setStatus("loading"); setAttempt((value) => value + 1) }}>{retryLabel}</Button></div>}
  </div>
}
