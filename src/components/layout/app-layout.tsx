"use client"

import * as React from "react"
import { motion } from "framer-motion"

import { cn } from "@/lib/utils"
import {
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar"
import { SidebarNav } from "./sidebar-nav"
import { Header } from "./header"
import { Footer } from "./footer"

interface AppLayoutProps {
  children: React.ReactNode
  className?: string
  businessName?: string
  userName?: string
  userRole?: string
}

export function AppLayout({
  children,
  className,
  businessName = "AgroInsumos",
  userName = "Usuario",
  userRole = "admin",
}: AppLayoutProps) {
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full">
        {/* Sidebar Navigation */}
        <SidebarNav
          businessName={businessName}
          userRole={userRole}
        />

        {/* Main Content Area */}
        <SidebarInset className="flex flex-col">
          {/* Header */}
          <Header
            businessName={businessName}
            userName={userName}
            userRole={userRole}
          />

          {/* Main Content */}
          <main
            className={cn(
              "flex-1 overflow-auto p-4 md:p-6",
              "bg-muted/30",
              className
            )}
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto w-full max-w-7xl"
            >
              {children}
            </motion.div>
          </main>

          {/* Footer */}
          <Footer />
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}
