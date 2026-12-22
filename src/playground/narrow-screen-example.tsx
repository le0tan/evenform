import { useState } from "react"
import { Camera, Download, Gauge, Keyboard, Maximize2, Plus, RotateCcw, Volume2 } from "lucide-react"
import { FilterBar } from "@/components/patterns/filter-bar"
import { Toolbar } from "@/components/patterns/layouts"
import { Button } from "@/components/ui/button"
import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const TYPES = ["All", "Screenshots", "Lead forms", "Playable ads", "Video review", "Creative audit", "Archived"]
const TOOLS = [["Restart", RotateCcw], ["Telemetry", Gauge], ["Key input", Keyboard], ["Screenshot", Camera], ["Download", Download], ["Sound", Volume2], ["Full screen", Maximize2]] as const

export function OneLineRowsExample() {
  const [width, setWidth] = useState(420)
  const [type, setType] = useState("All")
  return <>
      <h3>One-line rows</h3>
      <div className="flex max-w-xs flex-col gap-2"><Label id="scroll-row-width">Available width</Label><Slider aria-labelledby="scroll-row-width" min={280} max={860} value={width} onValueChange={(value) => setWidth(Array.isArray(value) ? value[0] : value)} /></div>
      <div className="flex max-w-full flex-col gap-4 rounded-lg border p-4" style={{ width }}>
        <Toolbar role="group" aria-label="Playback">
          <Select defaultValue="1×"><SelectTrigger aria-label="Speed"><SelectValue /></SelectTrigger><SelectContent>{["0.5×", "1×", "2×"].map((speed) => <SelectItem key={speed} value={speed}>{speed}</SelectItem>)}</SelectContent></Select>
          {TOOLS.map(([label, Icon]) => <IconButton key={label} label={label} variant="ghost"><Icon /></IconButton>)}
        </Toolbar>
        <FilterBar
          search={<Input aria-label="Search batches" placeholder="Search batches…" />}
          filters={<ToggleGroup aria-label="Batch type" value={[type]} onValueChange={(next) => next[0] && setType(next[0])}>{TYPES.map((item) => <ToggleGroupItem key={item} value={item}>{item}</ToggleGroupItem>)}</ToggleGroup>}
          actions={<Button><Plus />New</Button>}
        />
      </div>
  </>
}

export function CollapsibleSidebarExample() {
  const [phone, setPhone] = useState(false)
  return <>
      <h3>Collapsible sidebar</h3>
      <ToggleGroup aria-label="Preview width" value={[phone ? "phone" : "desktop"]} onValueChange={(next) => next[0] && setPhone(next[0] === "phone")}><ToggleGroupItem value="desktop">Desktop</ToggleGroupItem><ToggleGroupItem value="phone">Phone</ToggleGroupItem></ToggleGroup>
      <div className="max-w-full overflow-x-auto"><iframe title="Application with a collapsible sidebar" src={`${import.meta.env.BASE_URL}sidebar-example.html`} loading="lazy" className="h-[420px] max-w-none rounded-lg border" style={{ width: phone ? 375 : 860 }} /></div>
  </>
}
