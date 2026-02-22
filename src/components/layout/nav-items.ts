import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Package,
  Truck,
  BarChart3,
  Settings,
  ArrowRightLeft,
  Upload,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  badge?: string | number
  children?: NavItem[]
  permissions?: string[]
}

export const navItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    title: "POS",
    href: "/pos",
    icon: ShoppingCart,
    badge: "F1",
  },
  {
    title: "Ventas",
    href: "/sales",
    icon: Receipt,
  },
  {
    title: "Inventario",
    href: "/inventory",
    icon: Package,
  },
  {
    title: "Movimientos",
    href: "/inventory/movements",
    icon: ArrowRightLeft,
  },
  {
    title: "Compras",
    href: "/purchases",
    icon: Truck,
  },
  {
    title: "Cargar Factura",
    href: "/purchases/ocr",
    icon: Upload,
  },
  {
    title: "Reportes",
    href: "/reports",
    icon: BarChart3,
  },
  {
    title: "Configuracion",
    href: "/settings",
    icon: Settings,
    permissions: ["admin"],
  },
]

export function getNavItemsByRole(userRole?: string): NavItem[] {
  if (!userRole) {
    return navItems.filter((item) => !item.permissions || item.permissions.length === 0)
  }

  return navItems.filter((item) => {
    if (!item.permissions) return true
    return item.permissions.includes(userRole)
  })
}
