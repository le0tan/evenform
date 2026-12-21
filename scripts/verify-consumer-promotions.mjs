import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

// Behaviour promoted from product patches: pinned chart tooltips survive in-place
// updates and hovering another chart, onChart hands over the instance lifecycle,
// DataTable column alignment reaches header and sort button, Legend toggles.
const origin = process.env.EVENFORM_URL || 'http://127.0.0.1:4173'
const output = new URL('../evidence/consumer-promotions/', import.meta.url)
await mkdir(output, { recursive: true })
await writeFile(new URL('fixture.html', output), '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="./fixture.tsx"></script></body></html>')
await writeFile(new URL('fixture.tsx', output), `import React, { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/index.css'
import { EvenformChart } from '../../src/components/ui/evenform-chart'
import { Legend } from '../../src/components/patterns/legend'
import { DataTable, DataTableColumnHeader, useDataTable } from '../../src/components/ui/data-table'
const log = window.promotionTest = { charts: [], presses: [] }
const values = (shift) => Array.from({ length: 8 }, (_, i) => ({ x: 't' + i, y: ((i + shift) * 7) % 11 }))
const spec = (id, shift) => ({ type: 'line', animation: false, data: { id, values: values(shift) }, xField: 'x', yField: 'y', axes: [{ orient: 'bottom' }, { orient: 'left' }], crosshair: { xField: { visible: true } }, tooltip: { lockAfterClick: true } })
const rows = [{ id: 'a', name: 'Alpha', calls: 12 }, { id: 'b', name: 'Beta', calls: 1480 }, { id: 'c', name: 'Gamma', calls: 7 }]
const columns = [
  { accessorKey: 'name', header: ({ column }) => <DataTableColumnHeader column={column}>Name</DataTableColumnHeader> },
  { accessorKey: 'calls', meta: { align: 'end' }, header: ({ column }) => <DataTableColumnHeader column={column}>Calls</DataTableColumnHeader> },
]
function Table() { const table = useDataTable({ data: rows, columns, getRowId: (row) => row.id }); return <DataTable id="table" table={table} aria-label="Calls" /> }
function Fixture() {
  const [shift, setShift] = useState(0)
  const [mounted, setMounted] = useState(true)
  const [hidden, setHidden] = useState([])
  const first = useMemo(() => spec('first', shift), [shift])
  const second = useMemo(() => spec('second', 3), [])
  return <div style={{ width: 720, padding: 16 }}>
    <button id="update" onClick={() => setShift((v) => v + 1)}>Update</button>
    <button id="toggle" onClick={() => setMounted((v) => !v)}>Toggle</button>
    {mounted && <div id="first"><EvenformChart spec={first} label="First" description="First chart" onChart={(chart) => log.charts.push(chart ? 'ready' : 'released')} /></div>}
    <div id="second"><EvenformChart spec={second} label="Second" description="Second chart" /></div>
    <Legend id="legend" label="Series" items={['p50', 'p90'].map((value) => ({ value, label: value.toUpperCase(), marker: 'line', active: !hidden.includes(value) }))} onItemPress={(value, event) => { log.presses.push({ value, shift: event.shiftKey }); setHidden((h) => h.includes(value) ? h.filter((v) => v !== value) : [...h, value]) }} />
    <Legend id="static" label="Static" items={[{ value: 'a', label: 'A', color: 'warning' }]} />
    <Table />
  </div>
}
createRoot(document.getElementById('root')).render(<Fixture />)`)

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined })
const errors = []
const pass = (name) => console.log(`PASS ${name}`)
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 1100 }, reducedMotion: 'reduce' })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`${origin}/evidence/consumer-promotions/fixture.html`)
  await page.waitForFunction(() => document.querySelectorAll('.evenform-chart-canvas[aria-busy="false"]').length === 2)
  assert.deepEqual(await page.evaluate(() => window.promotionTest.charts), ['ready'])
  pass('onChart receives the instance after the first render')

  // VChart appends DOM tooltips to the body; attribute each visible one to the
  // chart whose area it overlaps.
  const tooltipShown = (id) => page.evaluate((id) => {
    const host = document.querySelector(`#${id} .evenform-chart-canvas`).getBoundingClientRect()
    return [...document.querySelectorAll('.vchart-tooltip-element')].some((element) => {
      const style = getComputedStyle(element), rect = element.getBoundingClientRect()
      return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0 && rect.width > 0 && rect.bottom > host.top && rect.top < host.bottom
    })
  }, id)
  const clickPlot = async (id) => {
    const box = await page.locator(`#${id} .evenform-chart-canvas`).boundingBox()
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.4)
    await page.mouse.click(box.x + box.width * 0.55, box.y + box.height * 0.4)
  }
  await clickPlot('first')
  await page.waitForTimeout(200)
  assert(await tooltipShown('first'), 'clicked step shows a tooltip')
  await page.mouse.move(5, 5)
  await page.waitForTimeout(200)
  assert(await tooltipShown('first'), 'pinned tooltip stays after pointer leaves')
  pass('lockAfterClick pins the tooltip')

  // The pinned step's value must follow the data: y = ((step + shift) * 7) % 11.
  const pinnedText = () => page.evaluate(() => [...document.querySelectorAll('.vchart-tooltip-element')].find((element) => getComputedStyle(element).visibility !== 'hidden')?.querySelector('.vchart-tooltip-content-box > .vchart-tooltip-column:last-child')?.textContent.trim())
  const step = Number((await page.evaluate(() => document.querySelector('.vchart-tooltip-title')?.textContent ?? '')).replace(/\D/g, ''))
  for (let shift = 1; shift <= 3; shift++) {
    await page.click('#update')
    await page.waitForTimeout(250)
    assert(await tooltipShown('first'), `pinned tooltip survives in-place update ${shift}`)
    assert.equal(await pinnedText(), String(((step + shift) * 7) % 11), `pinned tooltip shows current data after update ${shift}`)
  }
  pass('a pinned tooltip survives in-place spec updates with current values')

  const box = await page.locator('#second .evenform-chart-canvas').boundingBox()
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4)
  await page.waitForTimeout(200)
  assert(await tooltipShown('second'), 'hovered chart shows its tooltip')
  assert(await tooltipShown('first'), 'hovering another chart keeps the pinned tooltip')
  await page.mouse.move(5, 5)
  await page.waitForTimeout(200)
  assert(!(await tooltipShown('second')), 'an unpinned tooltip hides on pointer-out')
  pass('hovering another chart keeps the pin; unpinned tooltips still hide')

  await clickPlot('first')
  await page.mouse.move(5, 5)
  await page.click('#update')
  await page.waitForTimeout(250)
  assert(!(await tooltipShown('first')), 'second click releases the pin')
  pass('a second click releases the pin')

  await page.click('#toggle')
  await page.waitForTimeout(100)
  assert.deepEqual(await page.evaluate(() => window.promotionTest.charts), ['ready', 'released'])
  pass('onChart receives null before the instance is released')

  const align = await page.evaluate(() => {
    const table = document.querySelector('#table')
    const head = table.querySelectorAll('th')[1], cell = table.querySelector('tbody tr td:nth-child(2)'), sort = head.querySelector('.evenform-data-table-sort')
    const text = [...sort.childNodes].find((node) => node.nodeType === 3)
    const range = document.createRange(); range.selectNodeContents(text)
    const label = range.getBoundingClientRect(), content = cell.getBoundingClientRect(), style = getComputedStyle(cell)
    return { head: getComputedStyle(head).textAlign, cell: style.textAlign, labelRight: label.right, cellRight: content.right - parseFloat(style.paddingRight), firstHead: getComputedStyle(table.querySelector('th')).textAlign }
  })
  assert.equal(align.head, 'end'); assert.equal(align.cell, 'end'); assert.notEqual(align.firstHead, 'end')
  assert(Math.abs(align.labelRight - align.cellRight) <= 1.5, `sorted header label lines up with numbers (${align.labelRight} vs ${align.cellRight})`)
  pass('meta.align aligns header, sort label and cells')

  const legend = page.locator('#legend button')
  assert.equal(await legend.count(), 2)
  assert.equal(await page.locator('#static button').count(), 0)
  await legend.first().click({ modifiers: ['Shift'] })
  assert.equal(await legend.first().getAttribute('aria-pressed'), 'false')
  assert.equal(await page.locator('#legend li').first().getAttribute('data-inactive'), '')
  assert.deepEqual(await page.evaluate(() => window.promotionTest.presses), [{ value: 'p50', shift: true }])
  const marker = await page.locator('#legend .evenform-legend-marker').first().evaluate((element) => getComputedStyle(element).borderTopColor)
  assert.notEqual(marker, 'rgba(0, 0, 0, 0)', 'hidden entry keeps its colour')
  pass('Legend toggles carry modifier keys and hidden entries keep their colour')

  assert.deepEqual(errors, [])
  pass('No browser errors')
} finally {
  await browser.close()
}
