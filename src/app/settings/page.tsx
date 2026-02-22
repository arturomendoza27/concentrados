'use client'

import { useState, useEffect } from 'react'
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { 
  Settings, 
  Building2, 
  Users, 
  Printer,
  Save,
  RefreshCw
} from "lucide-react"
import { toast } from 'sonner'

interface BusinessConfig {
  id: string
  name: string
  nit?: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  ticketHeader?: string | null
  ticketFooter?: string | null
  ticketWidth: number
  currency: string
  taxRate: number
  lowStockAlert: number
}

export default function SettingsPage() {
  const [config, setConfig] = useState<BusinessConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  const [formData, setFormData] = useState({
    name: '',
    nit: '',
    address: '',
    phone: '',
    email: '',
    ticketHeader: '',
    ticketFooter: '¡Gracias por su compra!',
    ticketWidth: 58,
    taxRate: 0,
    lowStockAlert: 10,
  })

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch('/api/settings/business')
        const data = await response.json()
        
        if (data.success && data.data) {
          setConfig(data.data)
          setFormData({
            name: data.data.name || '',
            nit: data.data.nit || '',
            address: data.data.address || '',
            phone: data.data.phone || '',
            email: data.data.email || '',
            ticketHeader: data.data.ticketHeader || '',
            ticketFooter: data.data.ticketFooter || '¡Gracias por su compra!',
            ticketWidth: data.data.ticketWidth || 58,
            taxRate: data.data.taxRate || 0,
            lowStockAlert: data.data.lowStockAlert || 10,
          })
        }
      } catch (error) {
        console.error('Error fetching config:', error)
      } finally {
        setLoading(false)
      }
    }
    
    fetchConfig()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch('/api/settings/business', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      
      const data = await response.json()
      
      if (data.success) {
        toast.success('Configuración guardada')
        setConfig(data.data)
      } else {
        toast.error(data.error || 'Error al guardar')
      }
    } catch (error) {
      console.error('Error saving config:', error)
      toast.error('Error al guardar configuración')
    } finally {
      setSaving(false)
    }
  }

  const handleSeed = async () => {
    if (!confirm('Esto creará el usuario administrador inicial. ¿Continuar?')) return
    
    try {
      const response = await fetch('/api/auth/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Administrador',
          email: 'admin@agroinsumos.com',
          password: 'admin123',
        }),
      })
      
      const data = await response.json()
      
      if (data.success) {
        toast.success('Usuario administrador creado')
      } else {
        toast.error(data.error || 'Error al crear usuario')
      }
    } catch (error) {
      console.error('Error seeding:', error)
      toast.error('Error al crear usuario inicial')
    }
  }

  return (
    <AppLayout businessName="AgroInsumos" userName="Admin" userRole="admin">
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Configuración</h1>
            <p className="text-muted-foreground">
              Ajustes del sistema y del negocio
            </p>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </Button>
        </div>

        <Tabs defaultValue="business" className="space-y-4">
          <TabsList>
            <TabsTrigger value="business">Negocio</TabsTrigger>
            <TabsTrigger value="tickets">Tickets</TabsTrigger>
            <TabsTrigger value="system">Sistema</TabsTrigger>
          </TabsList>

          <TabsContent value="business" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Información del Negocio
                </CardTitle>
                <CardDescription>
                  Datos que aparecerán en los tickets y reportes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="name">Nombre del Negocio</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="AgroInsumos"
                    />
                  </div>
                  <div>
                    <Label htmlFor="nit">NIT / Identificación</Label>
                    <Input
                      id="nit"
                      value={formData.nit}
                      onChange={(e) => setFormData({ ...formData, nit: e.target.value })}
                      placeholder="900123456-7"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Teléfono</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="300 123 4567"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="contacto@agroinsumos.com"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="address">Dirección</Label>
                    <Input
                      id="address"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="Calle 10 # 20-30"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Parámetros del Sistema</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="taxRate">Tasa de Impuesto (%)</Label>
                    <Input
                      id="taxRate"
                      type="number"
                      step="0.01"
                      value={formData.taxRate}
                      onChange={(e) => setFormData({ ...formData, taxRate: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="lowStockAlert">Alerta de Stock Bajo</Label>
                    <Input
                      id="lowStockAlert"
                      type="number"
                      value={formData.lowStockAlert}
                      onChange={(e) => setFormData({ ...formData, lowStockAlert: parseInt(e.target.value) || 0 })}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Unidades mínimas para alertar
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tickets" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Printer className="h-5 w-5" />
                  Configuración de Tickets
                </CardTitle>
                <CardDescription>
                  Personaliza el formato de los tickets de venta
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Ancho del Ticket</Label>
                  <div className="flex gap-4 mt-2">
                    <Button
                      variant={formData.ticketWidth === 58 ? 'default' : 'outline'}
                      onClick={() => setFormData({ ...formData, ticketWidth: 58 })}
                    >
                      58mm
                    </Button>
                    <Button
                      variant={formData.ticketWidth === 80 ? 'default' : 'outline'}
                      onClick={() => setFormData({ ...formData, ticketWidth: 80 })}
                    >
                      80mm
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="ticketHeader">Mensaje Superior</Label>
                  <Input
                    id="ticketHeader"
                    value={formData.ticketHeader}
                    onChange={(e) => setFormData({ ...formData, ticketHeader: e.target.value })}
                    placeholder="¡Bienvenidos!"
                  />
                </div>

                <div>
                  <Label htmlFor="ticketFooter">Mensaje Inferior</Label>
                  <Input
                    id="ticketFooter"
                    value={formData.ticketFooter}
                    onChange={(e) => setFormData({ ...formData, ticketFooter: e.target.value })}
                    placeholder="¡Gracias por su compra!"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Usuarios y Acceso
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium">Usuario Administrador</p>
                    <p className="text-sm text-muted-foreground">
                      Crea el usuario inicial del sistema
                    </p>
                  </div>
                  <Button onClick={handleSeed}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Crear Admin
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Información del Sistema</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Versión</span>
                    <span>1.0.0</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Base de datos</span>
                    <Badge variant="outline">SQLite</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Framework</span>
                    <span>Next.js 16</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  )
}
