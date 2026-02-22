'use client'

import { useEffect, useState } from 'react'
import { POSView } from '@/components/pos'
import { Button } from '@/components/ui/button'
import { 
  LogOut, 
  Store,
  Menu,
  Wifi,
  WifiOff,
  Moon,
  Sun,
  Monitor
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useRouter } from 'next/navigation'

export default function POSPage() {
  const [userName, setUserName] = useState('Usuario')
  const [businessName, setBusinessName] = useState('AgroInsumos')
  // Initialize isOnline with current status
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const router = useRouter()
  const { theme, setTheme } = useTheme()

  // Initialize component
  useEffect(() => {
    // Fetch user info
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(result => {
        if (result.success && result.user) {
          setUserName(result.user.name)
        }
      })
      .catch(console.error)

    // Fetch business config
    fetch('/api/settings/business')
      .then(res => res.json())
      .then(result => {
        if (result.success && result.data) {
          setBusinessName(result.data.name)
        }
      })
      .catch(console.error)

    // Online/offline detection
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  const cycleTheme = () => {
    if (theme === 'light') setTheme('dark')
    else if (theme === 'dark') setTheme('system')
    else setTheme('light')
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* POS Header - Compact */}
      <header className="border-b bg-card px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => router.push('/')}
          >
            <Menu className="h-5 w-5" />
          </Button>
          
          <div className="flex items-center gap-2">
            <Store className="h-6 w-6 text-primary" />
            <div>
              <h1 className="font-bold text-lg leading-tight">{businessName}</h1>
              <p className="text-xs text-muted-foreground">Punto de Venta</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Connection Status */}
          <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
            isOnline ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
          }`}>
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
          </div>

          {/* Theme Toggle */}
          <Button variant="ghost" size="icon" onClick={cycleTheme}>
            {theme === 'dark' ? (
              <Moon className="h-5 w-5" />
            ) : theme === 'light' ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Monitor className="h-5 w-5" />
            )}
          </Button>

          {/* User Menu */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium">{userName}</p>
              <p className="text-xs text-muted-foreground">Cajero</p>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* POS Content */}
      <main className="flex-1 overflow-hidden">
        <POSView 
          onSaleComplete={(saleId) => {
            console.log('Sale completed:', saleId)
          }}
        />
      </main>

      {/* POS Footer - Minimal */}
      <footer className="border-t bg-card px-4 py-2 flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          <span>Presiona F1 para ayuda</span>
          <span>•</span>
          <span>Esc para limpiar carrito</span>
        </div>
        <div className="flex items-center gap-2">
          <span>Sincronizado</span>
        </div>
      </footer>
    </div>
  )
}
