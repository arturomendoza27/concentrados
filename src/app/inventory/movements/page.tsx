'use client'

import { useState, useEffect } from 'react'
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw
} from "lucide-react"
import { formatDate } from "@/lib/utils/format"

interface Movement {
  id: string
  type: string
  quantity: number
  previousStock: number
  newStock: number
  totalCost?: number | null
  reason?: string | null
  createdAt: string
  product?: { name: string }
  user?: { name: string }
}

const MOVEMENT_LABELS: Record<string, { label: string; color: string; icon: any }> = {
  ENTRADA: { label: 'Entrada', color: 'text-green-600 bg-green-50', icon: ArrowDownRight },
  SALIDA: { label: 'Salida', color: 'text-red-600 bg-red-50', icon: ArrowUpRight },
  AJUSTE: { label: 'Ajuste', color: 'text-amber-600 bg-amber-50', icon: RefreshCw },
  TRANSFERENCIA: { label: 'Transferencia', color: 'text-blue-600 bg-blue-50', icon: ArrowUpRight },
  DEVOLUCION: { label: 'Devolución', color: 'text-purple-600 bg-purple-50', icon: ArrowDownRight },
  MERMA: { label: 'Merma', color: 'text-orange-600 bg-orange-50', icon: ArrowUpRight },
}

export default function MovementsPage() {
  const [movements, setMovements] = useState<Movement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch movements from inventory report API
    const fetchMovements = async () => {
      try {
        const response = await fetch('/api/reports/inventory')
        const data = await response.json()
        
        if (data.success) {
          setMovements(data.data.recentMovements || [])
        }
      } catch (error) {
        console.error('Error fetching movements:', error)
      } finally {
        setLoading(false)
      }
    }
    
    fetchMovements()
  }, [])

  return (
    <AppLayout businessName="AgroInsumos" userName="Admin" userRole="admin">
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Movimientos de Inventario</h1>
            <p className="text-muted-foreground">
              Kardex - Historial de entradas y salidas
            </p>
          </div>
          <Button variant="outline" asChild>
            <a href="/inventory">Volver a Inventario</a>
          </Button>
        </div>

        {/* Movements Table */}
        <Card>
          <CardHeader>
            <CardTitle>Historial de Movimientos</CardTitle>
            <CardDescription>
              Registro de todos los movimientos de inventario
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-16rem)]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead className="text-right">Stock Ant.</TableHead>
                    <TableHead className="text-right">Stock Nuevo</TableHead>
                    <TableHead>Razón</TableHead>
                    <TableHead>Usuario</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        Cargando...
                      </TableCell>
                    </TableRow>
                  ) : movements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        No hay movimientos registrados
                      </TableCell>
                    </TableRow>
                  ) : (
                    movements.map((movement) => {
                      const config = MOVEMENT_LABELS[movement.type] || MOVEMENT_LABELS.AJUSTE
                      const Icon = config.icon
                      
                      return (
                        <TableRow key={movement.id}>
                          <TableCell className="text-sm">
                            {formatDate(movement.createdAt, 'datetime')}
                          </TableCell>
                          <TableCell>
                            <Badge className={`${config.color} border-0`}>
                              <Icon className="h-3 w-3 mr-1" />
                              {config.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            {movement.product?.name || 'Desconocido'}
                          </TableCell>
                          <TableCell className="text-right">
                            <span className={movement.type === 'ENTRADA' || movement.type === 'DEVOLUCION' ? 'text-green-600' : 'text-red-600'}>
                              {movement.type === 'ENTRADA' || movement.type === 'DEVOLUCION' ? '+' : '-'}
                              {movement.quantity}
                            </span>
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {movement.previousStock}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {movement.newStock}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {movement.reason || '-'}
                          </TableCell>
                          <TableCell className="text-sm">
                            {movement.user?.name || 'Sistema'}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
