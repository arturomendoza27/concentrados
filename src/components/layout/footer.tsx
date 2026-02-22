"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { Wifi, WifiOff, Database, Clock } from "lucide-react"

import { cn } from "@/lib/utils"

interface FooterProps {
  className?: string
}

export function Footer({ className }: FooterProps) {
  const [currentTime, setCurrentTime] = React.useState(new Date())
  const [isOnline, setIsOnline] = React.useState(true)

  React.useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      clearInterval(timer)
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("es-ES", {
      weekday: "short",
      day: "numeric",
      month: "short",
    })
  }

  return (
    <motion.footer
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className={cn(
        "sticky bottom-0 z-40 flex h-8 items-center justify-between border-t bg-background/95 px-4 text-xs text-muted-foreground backdrop-blur supports-[backdrop-filter]:bg-background/60",
        "md:px-6",
        className
      )}
    >
      <div className="flex items-center gap-3">
        {/* Connection status */}
        <div className="flex items-center gap-1.5">
          {isOnline ? (
            <>
              <Wifi className="size-3 text-emerald-500" />
              <span className="hidden sm:inline">En linea</span>
            </>
          ) : (
            <>
              <WifiOff className="size-3 text-destructive" />
              <span className="hidden sm:inline">Sin conexion</span>
            </>
          )}
        </div>

        <span className="hidden text-border md:inline">|</span>

        {/* Database status */}
        <div className="hidden items-center gap-1.5 md:flex">
          <Database className="size-3" />
          <span>DB: Activa</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Version */}
        <span className="hidden sm:inline">v1.0.0</span>

        <span className="text-border">|</span>

        {/* Current time */}
        <div className="flex items-center gap-1.5">
          <Clock className="size-3" />
          <span>
            {formatDate(currentTime)} {formatTime(currentTime)}
          </span>
        </div>
      </div>
    </motion.footer>
  )
}
