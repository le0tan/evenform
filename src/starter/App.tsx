import { useSyncExternalStore, type ReactElement, type ReactNode } from "react"
import { Home, Monitor, Moon, Settings, Sun, Users } from "lucide-react"
import { HeaderShell } from "@/components/patterns/header-layout"
import { PageHeader } from "@/components/patterns/layouts"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useTheme } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useIsMobile } from "@/hooks/use-mobile"

/** One list drives the header links and the phone drawer. Past about five, or once
 * they need groups, move to a desktop sidebar: src/playground/sidebar-app. */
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

function ThemeMenu({ trigger, children, side }: { trigger: ReactElement; children?: ReactNode; side?: "top" }) {
  const { theme, setTheme } = useTheme()
  const Current = (THEMES.find((item) => item.value === theme) ?? THEMES[0]).icon
  return <DropdownMenu>
    <DropdownMenuTrigger render={trigger}><Current />{children}</DropdownMenuTrigger>
    <DropdownMenuContent side={side} align={side ? "start" : "end"}>
      <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as typeof theme)}>
        {THEMES.map(({ value, label, icon: Icon }) => <DropdownMenuRadioItem key={value} value={value} closeOnClick><Icon />{label}</DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
}

/** Replace this small entry with product pages. No Showcase modules are imported. */
export default function App() {
  const page = usePage()
  const phone = useIsMobile()
  const current = (id: string) => id === page.id ? "page" as const : undefined
  return <TooltipProvider><SidebarProvider persistKey={false}>
    {phone && <Sidebar>
      <SidebarHeader><span className="px-3 py-2 font-medium">Product</span></SidebarHeader>
      <SidebarContent><nav aria-label="Main"><SidebarMenu>{PAGES.map(({ id, title, icon: Icon }) => <SidebarMenuItem key={id}>
        <SidebarMenuButton isActive={id === page.id} render={<a href={`#${id}`} aria-current={current(id)} />}><Icon /><span>{title}</span></SidebarMenuButton>
      </SidebarMenuItem>)}</SidebarMenu></nav></SidebarContent>
      <SidebarFooter><SidebarMenu><SidebarMenuItem><ThemeMenu side="top" trigger={<SidebarMenuButton />}><span>Theme</span></ThemeMenu></SidebarMenuItem></SidebarMenu></SidebarFooter>
    </Sidebar>}
    <HeaderShell className="min-w-0 flex-1" headerClassName="flex-nowrap" header={phone
      ? <><SidebarTrigger label="Open menu" /><span className="truncate text-label font-medium">{page.title}</span></>
      : <>
        <span className="mr-2 font-medium">Product</span>
        <nav aria-label="Main" className="flex gap-1">{PAGES.map(({ id, title }) => <Button key={id} size="sm" variant={id === page.id ? "secondary" : "ghost"} nativeButton={false} role="link" render={<a href={`#${id}`} aria-current={current(id)} />}>{title}</Button>)}</nav>
        <div className="ml-auto"><ThemeMenu trigger={<Button variant="ghost" size="icon" aria-label="Theme" />} /></div>
      </>}
    ><PageHeader title={page.title} /></HeaderShell>
  </SidebarProvider></TooltipProvider>
}
