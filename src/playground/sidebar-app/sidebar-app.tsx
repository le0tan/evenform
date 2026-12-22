import { useSyncExternalStore } from "react"
import { Home, Monitor, Moon, Settings, Sun, Users } from "lucide-react"
import { AppShell } from "@/components/patterns/app-shell"
import { PageHeader } from "@/components/patterns/layouts"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarTrigger } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useTheme } from "@/components/theme-provider"

/** One list drives the sidebar, its icon rail and the phone drawer. */
const PAGES = [
  { id: "workspace", title: "Workspace", icon: Home },
  { id: "people", title: "People", icon: Users },
  { id: "settings", title: "Settings", icon: Settings },
]
const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const

/** Replace with the product's router. */
function usePage() {
  const id = useSyncExternalStore(
    (notify) => { window.addEventListener("hashchange", notify); return () => window.removeEventListener("hashchange", notify) },
    () => window.location.hash.slice(1),
    () => "",
  )
  return PAGES.find((page) => page.id === id) ?? PAGES[0]
}

function ThemeMenu() {
  const { theme, setTheme } = useTheme()
  const current = THEMES.find((item) => item.value === theme) ?? THEMES[0]
  return <DropdownMenu>
    <DropdownMenuTrigger render={<SidebarMenuButton tooltip="Theme" />}><current.icon /><span>Theme</span></DropdownMenuTrigger>
    <DropdownMenuContent side="top" align="start">
      <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as typeof theme)}>
        {THEMES.map(({ value, label, icon: Icon }) => <DropdownMenuRadioItem key={value} value={value} closeOnClick><Icon />{label}</DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
}

/** For many destinations, or destinations in groups. With only a few, use the header in src/starter/App.tsx. */
export function SidebarApp() {
  const page = usePage()
  return <TooltipProvider><AppShell
    sidebar={<Sidebar collapsible="icon">
      <SidebarHeader><div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-label font-medium text-primary-foreground">P</span>
        <span className="font-medium">Product</span>
      </div></SidebarHeader>
      <SidebarContent><nav aria-label="Main"><SidebarMenu>{PAGES.map(({ id, title, icon: Icon }) => <SidebarMenuItem key={id}>
        <SidebarMenuButton tooltip={title} isActive={id === page.id} render={<a href={`#${id}`} aria-current={id === page.id ? "page" : undefined} />}><Icon /><span>{title}</span></SidebarMenuButton>
      </SidebarMenuItem>)}</SidebarMenu></nav></SidebarContent>
      <SidebarFooter><SidebarMenu><SidebarMenuItem><ThemeMenu /></SidebarMenuItem></SidebarMenu></SidebarFooter>
    </Sidebar>}
    header={<div className="flex min-w-0 items-center gap-toolbar"><SidebarTrigger /><span className="truncate text-label">{page.title}</span></div>}
  ><PageHeader title={page.title} /></AppShell></TooltipProvider>
}
