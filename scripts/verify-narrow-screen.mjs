import assert from "node:assert/strict"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { chromium } from "playwright"

// One-line rows, touch sizing and the collapsible sidebar, in the source server.
const origin = process.env.EVENFORM_URL || "http://127.0.0.1:5173"
const output = new URL("../evidence/narrow-screen/", import.meta.url)
await mkdir(output, { recursive: true })
/** Rewriting an unchanged fixture would make Vite reload pages that are being checked. */
const writeFixture = async (name, content) => { const file = new URL(name, output); if (await readFile(file, "utf8").catch(() => "") !== content) await writeFile(file, content) }
await writeFixture("fixture.html", '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="./fixture.tsx"></script></body></html>')
await writeFixture("fixture.tsx", `
import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {Bell,Camera,Copy,Download,Gauge,Keyboard,Maximize,Play,Search} from 'lucide-react';
import {Button} from '../../src/components/ui/button';
import {ButtonGroup} from '../../src/components/ui/button-group';
import {Checkbox} from '../../src/components/ui/checkbox';
import {Input} from '../../src/components/ui/input';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '../../src/components/ui/select';
import {Switch} from '../../src/components/ui/switch';
import {ToggleGroup,ToggleGroupItem} from '../../src/components/ui/toggle-group';
import {Toolbar} from '../../src/components/patterns/layouts';
import {FilterBar} from '../../src/components/patterns/filter-bar';
const query = new URLSearchParams(location.search);
document.documentElement.dir = query.get('dir') || 'ltr';
document.documentElement.dataset.density = query.get('density') || 'compact';
const icons = [Bell,Camera,Copy,Download,Gauge,Keyboard,Maximize,Play,Search];
const types = ['All 6','Trial 2','Custom fetch 3','Browser agent 1','Lead form 0','Creative 0','Refiner 0'];
const Pick = ({label}) => <Select defaultValue={label}><SelectTrigger aria-label={label}><SelectValue/></SelectTrigger><SelectContent><SelectItem value={label}>{label}</SelectItem></SelectContent></Select>;
function Types({initial='All 6',...props}){const [value,setValue]=useState([initial]);return <ToggleGroup aria-label="Types" value={value} onValueChange={next=>next.length&&setValue(next)} {...props}>{types.map(type=><ToggleGroupItem key={type} value={type}>{type}</ToggleGroupItem>)}</ToggleGroup>}
function Fixture(){const [extra,setExtra]=useState(false);return <main style={{padding:16,display:'grid',gap:16,minWidth:0}}>
<Toolbar data-testid="toolbar"><Pick label="1x"/><Pick label="Chase"/>{icons.map((Icon,i)=><Button key={i} size="icon" variant="ghost" aria-label={'Action '+i}><Icon/></Button>)}{extra&&<Button>Added later</Button>}</Toolbar>
<Types data-testid="types"/><Types data-testid="restored" initial="Refiner 0"/>
<Toolbar data-testid="nested"><Types/><Button>Refresh</Button></Toolbar>
<FilterBar data-testid="filters" search={<Input aria-label="Search" placeholder="Search"/>} filters={<><Types/><Pick label="Model"/></>} actions={<Button>New</Button>}/>
<Types data-testid="vertical" orientation="vertical"/>
<Toolbar data-testid="short"><Button size="xs">Tiny</Button><Button size="sm">Small</Button><Button>Medium</Button><Button size="lg">Large</Button></Toolbar>
<div style={{display:'flex',gap:48,padding:16}}><Switch aria-label="Switch"/><Checkbox aria-label="Checkbox"/></div>
<ButtonGroup data-testid="group"><Button size="icon" aria-label="Group 0"><Bell/></Button><Button size="icon" aria-label="Group 1"><Copy/></Button></ButtonGroup>
<button onClick={()=>setExtra(true)}>Add</button>
</main>}
createRoot(document.getElementById('root')).render(<Fixture/>);
`)

const report = { result: "fail", checks: [], measurements: {}, errors: [] }
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined })
const check = (name, condition, detail = "") => { assert(condition, `${name} ${detail}`); report.checks.push(name); console.log("PASS", name) }
const fixture = `${origin}/evidence/narrow-screen/fixture.html`
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
async function open(url, options = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options })
  const page = await context.newPage()
  page.on("pageerror", error => report.errors.push(error.message))
  page.on("console", message => { if (message.type() === "error") report.errors.push(message.text()) })
  await page.goto(url)
  await page.locator("main").waitFor()
  await page.evaluate(() => document.fonts.ready)
  await settle(page)
  return page
}
const touch = { hasTouch: true, isMobile: true }

/** Per outer row: is it one line, does it overflow, and how much of the item at the end edge shows. */
const readRows = page => page.evaluate(() => [...document.querySelectorAll("[data-scroll-row]")].filter(row => !row.parentElement.closest("[data-scroll-row]")).map(row => {
  const leaves = [...row.querySelectorAll("button, input, [role=combobox]")].filter(e => e.offsetWidth > 1 && e.ariaHidden !== "true" && !e.closest("[data-slot=scroll-row-arrow]"))
  const box = row.getBoundingClientRect(), rtl = getComputedStyle(row).direction === "rtl"
  const centers = leaves.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2 })
  let cut = 0
  for (const leaf of leaves) { const r = leaf.getBoundingClientRect(), edge = rtl ? box.left : box.right; if (r.left < edge && r.right > edge) cut = Math.min(edge - r.left, r.right - edge) }
  return { id: row.dataset.testid ?? row.parentElement.closest("[data-testid]")?.dataset.testid, lines: Math.max(...centers) - Math.min(...centers) < 2 ? 1 : 2, overflow: row.scrollWidth > row.clientWidth + 1, cut, scrolled: Math.abs(row.scrollLeft) > 1, gap: parseFloat(row.style.columnGap) || 0, arrows: [...row.querySelectorAll("[data-slot=scroll-row-arrow]")].filter(e => e.offsetParent).map(e => e.dataset.side).join() }
}))

async function touchRows(dir, density) {
  const page = await open(`${fixture}?dir=${dir}&density=${density}`, touch)
  let seen = 0
  const gaps = []
  for (let width = 330; width <= 780; width += 9) {
    await page.setViewportSize({ width, height: 844 })
    await settle(page)
    const rows = await readRows(page)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${dir} ${width}: page overflows`)
    for (const row of rows) {
      assert.equal(row.lines, 1, `${dir} ${density} ${width} ${row.id}: more than one line`)
      assert.equal(row.arrows, "", `${dir} ${width} ${row.id}: arrows on touch`)
      if (row.overflow && !row.scrolled) { seen++; gaps.push(row.gap); assert(row.cut >= 9, `${dir} ${density} ${width} ${row.id}: looks complete (cut ${row.cut})`) }
    }
  }
  check(`${dir}/${density}: touch rows keep one line and always show a cut item (${seen} overflowing)`, seen > 60)
  report.measurements[`gaps-${dir}-${density}`] = { median: gaps.sort((a, b) => a - b)[gaps.length >> 1], p90: gaps[Math.floor(gaps.length * 0.9)], max: gaps.at(-1) }
  if (dir === "ltr" && density === "compact") {
    await page.setViewportSize({ width: 390, height: 844 }); await settle(page)
    await page.screenshot({ path: new URL("touch.png", output).pathname })
    const restored = page.getByTestId("restored")
    check("A restored choice starts in view", await restored.evaluate(row => { const r = row.querySelector("[aria-pressed=true]").getBoundingClientRect(), b = row.getBoundingClientRect(); return r.left >= b.left && r.right <= b.right }))
    const before = await page.getByTestId("toolbar").evaluate(row => row.scrollWidth)
    await page.getByRole("button", { name: "Add", exact: true }).click(); await settle(page)
    check("Items added later are measured", await page.getByTestId("toolbar").evaluate((row, width) => row.scrollWidth > width, before) && (await readRows(page))[0].cut >= 9)
    check("A vertical group still stacks", await page.getByTestId("vertical").evaluate(group => !group.hasAttribute("data-scroll-row") && group.offsetHeight > 200))
  }
  await page.context().close()
}

async function mouseRows(dir) {
  // Reduced motion makes each scroll immediate, so the checks do not race an animation.
  const page = await open(`${fixture}?dir=${dir}`, { reducedMotion: "reduce" })
  const row = page.getByTestId("toolbar")
  const start = dir === "ltr" ? "left" : "right", end = dir === "ltr" ? "right" : "left"
  const arrows = async () => (await readRows(page))[0].arrows
  check(`${dir}: a mouse gets one arrow at the start`, await arrows() === end)
  const width = await row.evaluate(e => { const now = e.scrollWidth; for (const arrow of e.querySelectorAll("[data-slot=scroll-row-arrow]")) arrow.style.display = "none"; const without = e.scrollWidth; for (const arrow of e.querySelectorAll("[data-slot=scroll-row-arrow]")) arrow.style.display = ""; return [now, without] })
  check(`${dir}: an arrow takes no room`, width[0] === width[1], width.join())
  check(`${dir}: arrows stay out of the tab order and the accessibility tree`, await row.locator("[data-slot=scroll-row-arrow]").evaluate(e => e.ariaHidden === "true" && e.querySelector("button").tabIndex === -1))
  check(`${dir}: with a mouse too, a restored choice is clear of the arrows`, await page.getByTestId("restored").evaluate(e => { const r = e.querySelector("[aria-pressed=true]").getBoundingClientRect(); return [...e.querySelectorAll("[data-slot=scroll-row-arrow] button")].every(arrow => { const a = arrow.getBoundingClientRect(); return a.right <= r.left || a.left >= r.right }) }))
  await page.screenshot({ path: new URL(`mouse-${dir}.png`, output).pathname, fullPage: true })
  const arrow = side => row.locator(`[data-slot=scroll-row-arrow][data-side=${side}] button`)
  const inside = side => arrow(side).evaluate((e) => { const r = e.getBoundingClientRect(), b = e.closest("[data-scroll-row]").getBoundingClientRect(); return Math.min(r.left - b.left, b.right - r.right) === 2 })
  for (let i = 0; i < 6 && (await arrows()).includes(end); i++) {
    check(`${dir}: arrow ${i} sits 2px from the edge, where the mask leaves room for it`, await inside(end))
    // A raw click: the arrow may leave as soon as it is pressed, which locator.click()
    // takes for a miss and retries until it times out.
    const from = await row.evaluate(e => e.scrollLeft), box = await arrow(end).boundingBox()
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForFunction(([e, x]) => e.scrollLeft !== x, [await row.elementHandle(), from], { timeout: 5000 })
    await settle(page)
  }
  check(`${dir}: arrows reach the end`, await arrows() === start && await inside(start))
  await page.getByRole("button", { name: "Action 0", exact: true }).focus(); await settle(page)
  check(`${dir}: focus brings an item into view`, await page.getByRole("button", { name: "Action 0", exact: true }).evaluate(e => { const r = e.getBoundingClientRect(), b = e.closest("[data-scroll-row]").getBoundingClientRect(); return r.left >= b.left && r.right <= b.right }))
  await page.setViewportSize({ width: 1100, height: 844 })
  await page.waitForFunction(() => innerWidth === 1100 && !document.querySelector("[data-slot=scroll-row-arrow]"), null, { timeout: 5000 }).catch(() => {})
  await settle(page)
  check(`${dir}: nothing extra when everything fits`, (await readRows(page)).every(r => !r.overflow && r.arrows === "") && await row.evaluate(e => getComputedStyle(e).maskImage === "none" && !e.style.columnGap))
  await page.context().close()
}

async function touchTargets() {
  for (const density of ["compact", "comfortable"]) {
    const page = await open(`${fixture}?density=${density}`, touch)
    await page.setViewportSize({ width: 760, height: 1200 }); await settle(page)
    const probe = name => page.locator(name).first().evaluate(e => {
      e.scrollIntoView({ block: "center" })
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
      const own = (px, py) => { const hit = document.elementFromPoint(px, py); return hit && (hit === e || e.contains(hit)) }
      const reach = (dx, dy) => { let n = 0; while (n < 80 && own(x + dx * (n + 1), y + dy * (n + 1))) n++; return n }
      return { height: Math.round(r.height), width: Math.round(r.width), hitHeight: reach(0, -1) + reach(0, 1) + 1, hitWidth: reach(-1, 0) + reach(1, 0) + 1 }
    })
    const sizes = {}
    for (const [name, selector] of Object.entries({ icon: "[aria-label='Action 3']", select: "[aria-label='1x']", toggle: "[data-testid=types] [data-slot=toggle-group-item]", xs: "text=Tiny", sm: "text=Small", md: "text=Medium", lg: "text=Large", switch: "[role=switch]", checkbox: "[role=checkbox]" })) sizes[name] = await probe(selector)
    report.measurements[density] = sizes
    const tall = density === "compact" ? 36 : 40
    for (const name of ["icon", "select", "toggle", "md"]) check(`${density}: ${name} looks ${tall}px`, sizes[name].height === tall, JSON.stringify(sizes[name]))
    check(`${density}: sizes stay distinct`, sizes.xs.height < sizes.md.height && sizes.lg.height > sizes.md.height, JSON.stringify(sizes))
    for (const [name, size] of Object.entries(sizes)) check(`${density}: ${name} answers within 44px`, size.hitHeight >= 43 && (["xs", "switch"].includes(name) ? size.hitWidth >= 40 : size.hitWidth >= 43), JSON.stringify(size))
    check(`${density}: grouped buttons do not take each other's area`, await page.getByLabel("Group 0").evaluate(e => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.right - 2, r.top + r.height / 2)?.closest("button") === e }))
    await page.context().close()
  }
}

async function sidebar() {
  const example = `${origin}/sidebar-example.html`
  const desktop = await open(example, { viewport: { width: 1100, height: 700 } })
  const trigger = page => page.locator("[data-slot=sidebar-trigger]")
  await trigger(desktop).click(); await desktop.waitForTimeout(400)
  const rail = await desktop.evaluate(() => { const box = document.querySelector("[data-slot=sidebar-container]").getBoundingClientRect(); return [...document.querySelectorAll("[data-slot=sidebar-menu-button], [data-slot=sidebar-header] .size-8")].map(e => { const r = e.getBoundingClientRect(); return { left: r.left - box.left, right: box.right - r.right, width: r.width, height: r.height } }) })
  check("The icon rail centres whole square buttons", rail.length === 5 && rail.every(b => b.width === 32 && b.height === 32 && b.left === 8 && b.right === 8), JSON.stringify(rail))
  await desktop.screenshot({ path: new URL("rail.png", output).pathname })
  await desktop.reload(); await desktop.locator("main").waitFor()
  check("The collapsed state survives a reload", await desktop.locator("[data-slot=sidebar][data-state]").getAttribute("data-state") === "collapsed")
  await trigger(desktop).click(); await desktop.reload(); await desktop.locator("main").waitFor()
  check("So does the expanded state", await desktop.locator("[data-slot=sidebar][data-state]").getAttribute("data-state") === "expanded")
  await desktop.context().close()

  for (const reducedMotion of ["no-preference", "reduce"]) {
    const phone = await open(example, { ...touch, reducedMotion })
    const frames = await phone.evaluate(async () => {
      const lefts = []
      document.querySelector("[data-slot=sidebar-trigger]").click()
      for (const started = performance.now(); performance.now() - started < 500;) { const drawer = document.querySelector("[data-mobile=true]"); if (drawer) lefts.push(drawer.getBoundingClientRect().left); await new Promise(requestAnimationFrame) }
      return lefts
    })
    const moving = frames.filter(left => left < -1).length
    check(`Drawer motion, ${reducedMotion}`, frames.at(-1) === 0 && (reducedMotion === "reduce" ? moving <= 1 : moving >= 3), JSON.stringify(frames.slice(0, 12)))
    if (reducedMotion === "no-preference") {
      const drawer = phone.locator("[data-mobile=true]")
      await phone.screenshot({ path: new URL("drawer.png", output).pathname })
      await drawer.getByRole("button", { name: "Theme" }).click()
      await phone.getByRole("menuitemradio", { name: "Dark" }).click(); await phone.waitForTimeout(400)
      check("Changing a setting leaves the drawer open", await drawer.count() === 1)
      await drawer.getByRole("link", { name: "People" }).click(); await phone.waitForTimeout(500)
      check("Choosing a page closes the drawer", await drawer.count() === 0 && await phone.getByRole("heading", { name: "People" }).isVisible())
    }
    await phone.context().close()
  }
}

/** A few destinations: links in one header line on a wide screen, a drawer on a phone. */
async function starter() {
  const page = await open(`${origin}/starter.html`, { viewport: { width: 1280, height: 700 } })
  const header = page.locator("[data-slot=header-shell-header-content]")
  const links = page.getByRole("navigation", { name: "Main" }).getByRole("link")
  for (const width of [1280, 768]) {
    await page.setViewportSize({ width, height: 700 }); await settle(page)
    check(`Starter ${width}: links in one header line, no sidebar`, await links.count() === 3 && await header.evaluate(e => e.offsetHeight) <= 60 && await page.locator("[data-slot=sidebar], [data-slot=sidebar-trigger]").count() === 0)
  }
  await page.screenshot({ path: new URL("starter-wide.png", output).pathname })
  await links.filter({ hasText: "People" }).click()
  await page.getByRole("heading", { name: "People" }).waitFor({ timeout: 3000 }).catch(() => {})
  check("Starter: a header link opens its page", await page.getByRole("heading", { name: "People" }).isVisible() && await links.filter({ hasText: "People" }).getAttribute("aria-current") === "page")
  await page.setViewportSize({ width: 767, height: 700 }); await settle(page)
  check("Starter 767: links move into the drawer", await links.count() === 0 && await page.locator("[data-slot=sidebar-trigger]").isVisible())
  await page.locator("[data-slot=sidebar-trigger]").click(); await page.waitForTimeout(400)
  await page.screenshot({ path: new URL("starter-phone.png", output).pathname })
  await page.locator("[data-mobile=true]").getByRole("link", { name: "Settings" }).click(); await page.waitForTimeout(400)
  check("Starter: choosing a page closes the drawer", await page.locator("[data-mobile=true]").count() === 0 && await page.getByRole("heading", { name: "Settings" }).isVisible())
  await page.context().close()
}

try {
  const results = await Promise.allSettled([touchRows("ltr", "compact"), touchRows("rtl", "compact"), touchRows("ltr", "comfortable"), mouseRows("ltr"), mouseRows("rtl"), touchTargets(), sidebar(), starter()])
  const failed = results.filter(result => result.status === "rejected").map(result => result.reason)
  for (const error of failed) console.error("FAIL", error.message)
  if (failed.length) throw failed[0]
  assert.deepEqual(report.errors, [])
  report.result = "pass"
} finally {
  await writeFile(new URL("report.json", output), JSON.stringify(report, null, 2))
  await browser.close()
}
