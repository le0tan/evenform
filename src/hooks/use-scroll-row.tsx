import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

/** Largest gap added, in px, while looking for one that cuts an item. Rows with
 * many short items need a few px; two or three long labels may need most of it. */
const MAX_EXTRA_GAP = 20
const ROW = "[data-scroll-row]"
const CONTROL = "button, a[href], input, select, textarea, [role=combobox]"

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect
const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)")
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean(document.querySelector('html[data-motion="reduce"]'))

/** What the eye reads as separate items: a group of controls is read through.
 * Hidden form inputs and the row's own arrows take no space, so they do not count. */
function itemsOf(row: Element): HTMLElement[] {
  return ([...row.children] as HTMLElement[]).flatMap((child) => {
    if (child.offsetWidth <= 1 || child.dataset.slot === "scroll-row-arrow" || ["absolute", "fixed"].includes(getComputedStyle(child).position)) return []
    return !child.matches(CONTROL) && child.querySelectorAll(CONTROL).length > 1 ? itemsOf(child) : [child]
  })
}

function setGap(rows: { element: HTMLElement; gap: number }[], extra: number) {
  for (const { element, gap } of rows) element.style.columnGap = extra ? `${gap + extra}px` : ""
}

/** Adds the smallest gap that leaves the item at the end edge visibly cut, so a
 * row never happens to stop between two items and look complete. */
function cutLastItem(row: HTMLElement) {
  const rows = [row, ...row.querySelectorAll<HTMLElement>(ROW)].map((element) => ({ element, gap: parseFloat(getComputedStyle(element).columnGap) || 0 }))
  const rtl = getComputedStyle(row).direction === "rtl"
  const box = row.getBoundingClientRect()
  const items = itemsOf(row)
  const starts = () => items.map((item) => {
    const rect = item.getBoundingClientRect()
    return rtl ? box.right - rect.right + row.scrollLeft : rect.left - box.left + row.scrollLeft
  })
  // Two measurements give each item's shift per pixel, whatever the nesting.
  const base = starts()
  setGap(rows, MAX_EXTRA_GAP)
  const shift = starts().map((start, index) => (start - base[index]) / MAX_EXTRA_GAP)
  let best = { extra: 0, miss: Infinity }
  for (let extra = 0; extra <= MAX_EXTRA_GAP && best.miss > 0; extra += 0.5) {
    items.forEach((item, index) => {
      const width = item.offsetWidth
      const visible = row.clientWidth - base[index] - shift[index] * extra
      if (visible <= 0 || visible >= width) return
      // An icon needs about half showing. A long label needs its text, not just
      // its padding, to be cut.
      const low = Math.min(width * 0.4, 24)
      const high = Math.max(width * 0.65, width - 24)
      const miss = visible < low ? low - visible : visible > high ? visible - high : 0
      if (miss < best.miss) best = { extra, miss }
    })
  }
  setGap(rows, best.extra)
}

/** Keeps controls on one line. When they do not fit the row scrolls, and shows
 * that it does: touch always sees the next item cut in half, a mouse gets edge
 * arrows. Put `ref`, `rowProps`, `before` and `after` on one flex container. */
export function useScrollRow<T extends HTMLElement = HTMLDivElement>({ ref: outerRef, disabled = false }: { ref?: Ref<T>; disabled?: boolean } = {}) {
  const [row, setRow] = useState<T | null>(null)
  const [edges, setEdges] = useState({ left: false, right: false, rtl: false })
  const readerMoved = useRef(false)

  const ref = useCallback((element: T | null) => {
    setRow(element)
    if (typeof outerRef !== "function") {
      if (outerRef) outerRef.current = element
      return
    }
    const cleanup = outerRef(element)
    if (typeof cleanup === "function") return () => { setRow(null); cleanup() }
  }, [outerRef])

  useIsomorphicLayoutEffect(() => {
    // A row inside another row leaves scrolling to the outer one.
    if (!row || disabled || row.parentElement?.closest(ROW)) return
    const pointer = finePointer()
    const reveal = (item: HTMLElement, behavior: ScrollBehavior) => {
      const box = row.getBoundingClientRect(), rect = item.getBoundingClientRect(), room = 44
      if (rect.width > box.width - 2 * room) return
      const by = rect.left < box.left + room ? rect.left - box.left - room : rect.right > box.right - room ? rect.right - box.right + room : 0
      if (by) row.scrollBy({ left: by, behavior: reducedMotion() ? "auto" : behavior })
    }
    const sync = () => {
      const hidden = row.scrollWidth - row.clientWidth
      const rtl = getComputedStyle(row).direction === "rtl"
      const offset = row.scrollLeft + (rtl ? hidden : 0)
      const next = { left: hidden > 1 && offset > 1, right: hidden > 1 && offset < hidden - 1, rtl }
      setEdges((old) => old.left === next.left && old.right === next.right && old.rtl === next.rtl ? old : next)
    }
    const layout = () => {
      setGap([row, ...row.querySelectorAll<HTMLElement>(ROW)].map((element) => ({ element, gap: 0 })), 0)
      row.style.setProperty("--_row-gap", getComputedStyle(row).columnGap)
      if (row.scrollWidth > row.clientWidth + 1) {
        if (!pointer.matches) cutLastItem(row)
        // A choice restored from a URL or storage may start outside the row. Keep
        // it in view while fonts and widths settle, until the reader takes over.
        const chosen = [...row.querySelectorAll<HTMLElement>("[aria-pressed=true]")].filter((item) => item.closest("[data-slot=toggle-group]"))
        if (!readerMoved.current && chosen.length === 1) reveal(chosen[0], "auto")
      } else {
        readerMoved.current = false
      }
      sync()
    }
    const sizes = new ResizeObserver(layout)
    const watch = () => { sizes.disconnect(); sizes.observe(row); for (const item of itemsOf(row)) sizes.observe(item) }
    const content = new MutationObserver((records) => {
      if (records.some((record) => [...record.addedNodes, ...record.removedNodes].some((node) => !(node instanceof HTMLElement && node.dataset.slot === "scroll-row-arrow")))) { watch(); layout() }
    })
    const onInput = () => { readerMoved.current = true }
    // Choosing a half-visible item brings all of it into view.
    const onClick = (event: MouseEvent) => {
      const item = row.scrollWidth > row.clientWidth + 1 && itemsOf(row).find((candidate) => candidate.contains(event.target as Node))
      if (item) reveal(item, "smooth")
    }
    layout()
    watch()
    content.observe(row, { childList: true, subtree: true })
    row.addEventListener("scroll", sync, { passive: true })
    row.addEventListener("click", onClick)
    for (const type of ["pointerdown", "wheel", "keydown"]) row.addEventListener(type, onInput, { passive: true })
    pointer.addEventListener("change", layout)
    return () => {
      sizes.disconnect()
      content.disconnect()
      row.removeEventListener("scroll", sync)
      row.removeEventListener("click", onClick)
      for (const type of ["pointerdown", "wheel", "keydown"]) row.removeEventListener(type, onInput)
      pointer.removeEventListener("change", layout)
    }
  }, [row, disabled])

  // Tab and arrow keys already bring items into view, so these are for pointers only.
  const arrow = (side: "left" | "right"): ReactNode => !disabled && edges[side] && <span data-slot="scroll-row-arrow" data-side={side} aria-hidden="true">
    <button type="button" tabIndex={-1} onMouseDown={(event) => event.preventDefault()} onClick={(event) => {
      event.stopPropagation()
      row?.scrollBy({ left: (side === "left" ? -0.7 : 0.7) * row.clientWidth, behavior: reducedMotion() ? "auto" : "smooth" })
    }}>{side === "left" ? <ChevronLeftIcon /> : <ChevronRightIcon />}</button>
  </span>

  return {
    ref,
    rowProps: disabled ? {} : { "data-scroll-row": "", "data-scroll-left": edges.left || undefined, "data-scroll-right": edges.right || undefined },
    // Sticky positioning only works from the side the content starts on.
    before: arrow(edges.rtl ? "right" : "left"),
    after: arrow(edges.rtl ? "left" : "right"),
  }
}
