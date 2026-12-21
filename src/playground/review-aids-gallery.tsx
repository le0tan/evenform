import { useMemo, useState } from "react"
import { DownloadIcon, FileTextIcon, ImageIcon, RefreshCwIcon, ScrollTextIcon, Share2Icon } from "lucide-react"
import { FacetList } from "@/components/patterns/facet-list"
import { Legend } from "@/components/patterns/legend"
import { PageSection } from "@/components/patterns/layouts"
import { ListRow } from "@/components/patterns/list-row"
import { ProportionBar, type ProportionSegment } from "@/components/patterns/proportion-bar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { CodeBlock } from "@/components/ui/code-block"
import { IconButton } from "@/components/ui/icon-button"
import { Identifier } from "@/components/ui/identifier"
import { JsonTree } from "@/components/ui/json-tree"
import { PaginationBar } from "@/components/ui/pagination-bar"
import { StatusDot, type StatusTone } from "@/components/ui/status-dot"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Prose, ProseTable } from "@/components/ui/typography"
import { parseJsonDocument, stringifyJson } from "@/lib/json"

type Run = { id: string; source: string; status: "completed" | "running" | "failed" | "queued" | "cancelled"; outcome: string; region: string; channel: string }

const statuses: Record<Run["status"], { label: string; tone: StatusTone; pulse?: boolean; badge: "success" | "info" | "destructive" | "outline" | "secondary" }> = {
  completed: { label: "Completed", tone: "success", badge: "success" },
  running: { label: "Running", tone: "info", pulse: true, badge: "info" },
  failed: { label: "Failed", tone: "destructive", badge: "destructive" },
  queued: { label: "Queued", tone: "neutral", badge: "outline" },
  cancelled: { label: "Cancelled", tone: "neutral-subtle", badge: "secondary" },
}
const outcomes = ["Goal reached", "Time budget", "Action budget", "No progress", "Error"]
const regions = ["North", "South", "East", "West", "Central", "Coastal", "Highland"]
const channels = ["Web", "Mobile", "Partner"]
const statusCycle: Run["status"][] = ["completed", "completed", "running", "failed", "completed", "queued", "completed", "cancelled", "completed", "completed", "running"]
const runs: Run[] = Array.from({ length: 87 }, (_, index) => ({
  id: `run_${(0x5f3a9c00 + index * 7919).toString(16)}${(index * 104729).toString(16).padStart(8, "0")}`,
  source: `https://assets.example.com/library/2026/collection-${(index % 9) + 1}/item-${1000 + index}.html`,
  status: statusCycle[index % statusCycle.length],
  outcome: outcomes[(index * 7) % 5 === 4 && index % 3 ? 0 : (index * 7) % 5],
  region: regions[(index * index + 3) % regions.length],
  channel: channels[index % 5 === 0 ? 2 : index % 2],
}))

const latencySeries = [
  { value: "p50", label: "P50", latest: "84 ms" },
  { value: "p90", label: "P90", latest: "212 ms" },
  { value: "p99", label: "P99", latest: "640 ms" },
]

const payloadText = `{
  "request_id": 9007199254740993123,
  "model": { "name": "sol-mini", "reasoning": "low", "temperature": 0.2 },
  "budgets": { "actions": 80, "seconds": 600, "early_stop": true },
  "steps": [
    { "id": "frame-0001", "tool": "observe", "status": "executed", "elapsed": 1.42 },
    { "id": "frame-0002", "tool": "tap", "status": "executed", "args": { "x": 212, "y": 488 } },
    { "id": "frame-0003", "tool": "swipe", "status": "refused", "reason": null }
  ],
  "tags": ["puzzle", "single-player"]
}`

export function ReviewAidsGallery() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [selectedRun, setSelectedRun] = useState(runs[2].id)
  const [outcome, setOutcome] = useState<string | null>(null)
  const [regionFilter, setRegionFilter] = useState<string[]>([])
  const [channelFilter, setChannelFilter] = useState<string[]>([])
  const payload = useMemo(() => parseJsonDocument(payloadText), [])
  // null shows every series. A press isolates one; a modified press adds or removes it.
  const [shownSeries, setShownSeries] = useState<string[] | null>(null)
  const pressSeries = (value: string, event: { metaKey: boolean; ctrlKey: boolean; shiftKey: boolean }) => {
    const all = latencySeries.map((series) => series.value)
    const shown = shownSeries ?? all
    if (event.metaKey || event.ctrlKey || event.shiftKey) {
      const next = shown.includes(value) ? shown.filter((item) => item !== value) : [...shown, value]
      setShownSeries(next.length === 0 || next.length === all.length ? null : next)
    } else setShownSeries(shown.length === 1 && shown[0] === value ? null : [value])
  }

  const ended = runs.filter((run) => run.status !== "running" && run.status !== "queued")
  const matches = (run: Run, skip?: "region" | "channel" | "outcome") =>
    (skip === "region" || !regionFilter.length || regionFilter.includes(run.region)) &&
    (skip === "channel" || !channelFilter.length || channelFilter.includes(run.channel)) &&
    (skip === "outcome" || !outcome || (run.outcome === outcome && ended.includes(run)))
  const count = (items: Run[], key: "region" | "channel" | "outcome", values: string[]) =>
    values.map((value) => ({ value, count: items.filter((run) => run[key] === value).length }))
      .sort((a, b) => b.count - a.count)
  const outcomeColors = ["success", "series-2", "series-6", "warning", "destructive"] as const
  const outcomeSegments: ProportionSegment[] = [
    ...outcomes.map((value, index) => ({
      value,
      label: value,
      count: ended.filter((run) => run.outcome === value && matches(run, "outcome")).length,
      color: outcomeColors[index],
    })),
    { value: "unfinished", label: "Not finished", count: runs.filter((run) => !ended.includes(run) && matches(run, "outcome")).length, color: "neutral-subtle", selectable: false },
  ]
  const filtered = runs.filter((run) => matches(run))
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize)
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visiblePage = Math.min(page, pageCount)

  return (
    <div className="preview-stack">
      <PageSection id="example-pagination-bar" title="Pagination bar">
        <div className="form-stack">
          <Table>
            <TableHeader><TableRow><TableHead>Run</TableHead><TableHead>Status</TableHead><TableHead>Region</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((run) => (
                <TableRow key={run.id}>
                  <TableCell><Identifier value={run.id} truncate="middle" copyLabel="Copy run ID" /></TableCell>
                  <TableCell><Badge variant={statuses[run.status].badge}><StatusDot tone={statuses[run.status].tone} pulse={statuses[run.status].pulse} />{statuses[run.status].label}</Badge></TableCell>
                  <TableCell>{run.region}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PaginationBar
            page={visiblePage}
            pageSize={pageSize}
            total={filtered.length}
            pageSizes={[5, 10, 20]}
            onPageChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          />
        </div>
      </PageSection>

      <PageSection id="example-identifier" title="Identifiers">
        <div className="form-stack" style={{ maxWidth: "28rem" }}>
          <Identifier value={runs[0].id} truncate="middle" copyLabel="Copy run ID" />
          <Identifier value={runs[0].id} truncate="start" tail={8} copyLabel="Copy run ID" />
          <Identifier value={runs[3].source} display="assets.example.com/…/item-1003.html" href={runs[3].source} openLabel="Open source page" copyLabel="Copy source URL" />
          <Identifier value={runs[5].source} mono={false} copyLabel="Copy source URL" />
        </div>
      </PageSection>

      <PageSection id="example-icon-button" title="Icon buttons">
        <div className="toolbar">
          <IconButton label="Refresh now" variant="outline"><RefreshCwIcon /></IconButton>
          <IconButton label="Share this run"><Share2Icon /></IconButton>
          <IconButton label="Download report" nativeButton={false} render={<a href="#components/review" download="report.md" />}><DownloadIcon /></IconButton>
          <IconButton label="Open log" size="icon-sm" disabled><ScrollTextIcon /></IconButton>
        </div>
      </PageSection>

      <PageSection id="example-status-dot" title="Status">
        <div className="toolbar">
          {Object.entries(statuses).map(([key, status]) => (
            <StatusDot key={key} tone={status.tone} pulse={status.pulse}>{status.label}</StatusDot>
          ))}
        </div>
        <div className="toolbar">
          {Object.entries(statuses).map(([key, status]) => (
            <Badge key={key} variant={status.badge}><StatusDot tone={status.tone} pulse={status.pulse} />{status.label}</Badge>
          ))}
        </div>
      </PageSection>

      <PageSection id="example-list-row" title="List rows">
        <div className="gallery-grid">
          <Card><CardContent className="flex flex-col gap-1" role="list" aria-label="Runs">
            {runs.slice(0, 6).map((run) => (
              <div role="listitem" key={run.id}>
                <ListRow
                  selected={selectedRun === run.id}
                  onClick={() => setSelectedRun(run.id)}
                  tone={statuses[run.status].tone}
                  title={<span className="font-mono text-[length:var(--ds-text-label)]">…{run.id.slice(-10)}</span>}
                  description={`${run.region} · ${run.channel} · ${run.outcome}`}
                  trailing={statuses[run.status].label}
                />
              </div>
            ))}
          </CardContent></Card>
          <Card><CardContent className="flex flex-col gap-1">
            <ListRow leading={<FileTextIcon />} title="Run report" description="Markdown · 4 sections" chevron aria-haspopup="dialog" />
            <ListRow leading={<ImageIcon />} title="Screenshots" description="36 frames" chevron aria-haspopup="dialog" />
            <ListRow leading={<ScrollTextIcon />} title="Execution log" description="Not recorded for this run" disabled />
          </CardContent></Card>
        </div>
      </PageSection>

      <PageSection id="example-proportion-bar" title="Outcomes">
        <ProportionBar
          label="Runs by outcome"
          segments={outcomeSegments}
          selected={outcome}
          onSelectedChange={(value) => { setOutcome(value); setPage(1) }}
        />
      </PageSection>

      <PageSection id="example-legend" title="Legends">
        <div className="gallery-grid">
          <Legend
            label="Service categories"
            items={[
              { value: "core", label: "Core service", color: "info" },
              { value: "model", label: "Model", color: "series-3" },
              { value: "queue", label: "Queue", color: "warning" },
              { value: "external", label: "External data", color: "neutral" },
            ]}
          />
          <Legend
            label="Latency percentiles"
            items={latencySeries.map((series) => ({
              value: series.value,
              label: series.label,
              marker: "line",
              detail: series.latest,
              active: !shownSeries || shownSeries.includes(series.value),
            }))}
            onItemPress={pressSeries}
          />
        </div>
      </PageSection>

      <PageSection id="example-facet-list" title="Facets">
        <div className="gallery-grid">
          <FacetList
            title="Region"
            options={count(runs.filter((run) => matches(run, "region")), "region", regions)}
            selected={regionFilter}
            onSelectedChange={(next) => { setRegionFilter(next); setPage(1) }}
            limit={4}
          />
          <FacetList
            title="Channel"
            summary={`${filtered.length} of ${runs.length} runs`}
            options={count(runs.filter((run) => matches(run, "channel")), "channel", channels)}
            selected={channelFilter}
            onSelectedChange={(next) => { setChannelFilter(next); setPage(1) }}
          />
        </div>
      </PageSection>

      <PageSection id="example-json-tree" title="Structured payload">
        <div className="gallery-grid">
          {payload.ok && <JsonTree label="Request payload" value={payload.value} />}
          {payload.ok && <CodeBlock language="json" filename="request.json" code={stringifyJson(payload.value)} />}
        </div>
      </PageSection>

      <PageSection id="example-markdown-prose" title="Markdown in Prose">
        <Card><CardContent>
          <Prose><MarkdownOutput /></Prose>
        </CardContent></Card>
      </PageSection>
    </div>
  )
}

/** The elements a Markdown renderer emits, written out so the Showcase needs no parser. */
function MarkdownOutput() {
  return (
    <>
      <h2>Summary</h2>
      <p>The core loop was <strong>demonstrated</strong>. Level completion was not evaluated.</p>
      <ul>
        <li>Two swipes exposed the fill loop<ul><li>The board resets after all tiles are filled</li></ul></li>
        <li>A later turn confirmed the remaining path</li>
      </ul>
      <blockquote><p>Partial report: the run hit its time budget before the wrap-up step.</p></blockquote>
      <ProseTable label="Steps">
        <thead><tr><th>Step</th><th>Tool</th><th>Result</th><th>Elapsed</th></tr></thead>
        <tbody>
          <tr><td>frame-0001</td><td>observe</td><td>Board visible</td><td>1.4 s</td></tr>
          <tr><td>frame-0002</td><td>tap</td><td>Tile selected</td><td>0.8 s</td></tr>
          <tr><td>frame-0003</td><td>swipe</td><td>Refused: outside the play area</td><td>—</td></tr>
        </tbody>
      </ProseTable>
      <p>Run <code>replay --from frame-0002</code> to reproduce.</p>
      <pre><code>{`replay --from frame-0002 \\\n  --budget 120`}</code></pre>
      <hr />
      <ol><li>Check the reset condition</li><li>Re-run with a larger action budget</li></ol>
    </>
  )
}
