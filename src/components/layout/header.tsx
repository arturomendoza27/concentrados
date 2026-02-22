"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { Bell, Menu, Moon, Sun, Monitor } from "lucide-react"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { useSidebar, SidebarTrigger } from "@/components/ui/sidebar"
import { UserMenu } from "./user-menu"

interface HeaderProps {
  businessName?: string
  userName?: string
  userRole?: string
}

export function Header({
  businessName = "AgroInsumos",
  userName = "Usuario",
  userRole = "admin",
}: HeaderProps) {
  const { theme, setTheme } = useTheme()
  const { isMobile, toggleSidebar } = useSidebar()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <header
      className={cn(
        "sticky top-0 z-50 flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60",
        "md:px-6"
      )}
    >
      {/* Mobile menu button */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center gap-2"
      >
        {isMobile ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="md:hidden"
          >
            <Menu className="size-5" />
            <span className="sr-only">Toggle menu</span>
          </Button>
        ) : (
          <SidebarTrigger className="-ml-2" />
        )}
      </motion.div>

      {/* Business name - visible on mobile */}
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center gap-2 md:hidden"
      >
        <span className="font-semibold text-sm truncate">{businessName}</span>
      </motion.div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right side actions */}
      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        {mounted && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setTheme("light")}>
                <Sun className="mr-2 size-4" />
                Claro
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("dark")}>
                <Moon className="mr-2 size-4" />
                Oscuro
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("system")}>
                <Monitor className="mr-2 size-4" />
                Sistema
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="size-4" />
              <Badge
                variant="destructive"
                className="absolute -right-1 -top-1 h-4 min-w-4 px-1 text-[10px]"
              >
                3
              </Badge>
              <span className="sr-only">Notificaciones</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="p-4 text-sm">
              <div className="mb-2 font-medium">Notificaciones</div>
              <div className="space-y-3 text-muted-foreground">
                <div className="flex items-start gap-2">
                  <div className="size-2 mt-1.5 rounded-full bg-amber-500" />
                  <div>
                    <p className="text-foreground text-sm">Stock bajo: Fertilizante NPK</p>
                    <p className="text-xs">Hace 5 minutos</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="size-2 mt-1.5 rounded-full bg-emerald-500" />
                  <div>
                    <p className="text-foreground text-sm">Venta completada #1234</p>
                    <p className="text-xs">Hace 15 minutos</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="size-2 mt-1.5 rounded-full bg-rose-500" />
                  <div>
                    <p className="text-foreground text-sm">Factura pendiente de pago</p>
                    <p className="text-xs">Hace 1 hora</p>
                  </div>
                </div>
              </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User menu */}
        <UserMenu userName={userName} userRole={userRole} />
      </div>
    </header>
  )
}
