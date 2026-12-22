import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "../../index.css"
import { ThemeProvider } from "@/components/theme-provider"
import { SidebarApp } from "./sidebar-app"

createRoot(document.getElementById("root")!).render(
  <StrictMode><ThemeProvider defaultTheme="light" storageKey="app-theme"><SidebarApp /></ThemeProvider></StrictMode>,
)
