'use client'

import { useState, useEffect } from 'react'
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
  ShoppingCart, 
  Plus, 
  Search, 
  Eye,
  DollarSign,
  TrendingUp,
  Calendar
} from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import { SaleDetailModal } from './sale-detail-modal'

interface Sale {
  id: string
  invoiceNumber: string
  saleDate: string
  total: number
  subtotal: number
  status: string
  paymentMethod: string
  customerName?: string | null
  user?: { name: string } | null
  details?: any[]
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [showDetail, setShowDetail] = useState(false)

  const fetchSales = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/sales?limit=50')
      const data = await response.json()
      
      if (data.success) {
        setSales(data.data)
      }
    } catch (error) {
      console.error('Error fetching sales:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSales()
  }, [])

  const filteredSales = sales.filter(s => 
    s.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    (s.customerName && s.customerName.toLowerCase().includes(search.toLowerCase()))
  )

  // Calculate totals
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const todaySales = sales.filter(s => new Date(s.saleDate) >= today)
  const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0)
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
  const monthSales = sales.filter(s => new Date(s.saleDate) >= monthStart)
  const monthTotal = monthSales.reduce((sum, s) => sum + s.total, 0)

  const handleViewDetail = async (sale: Sale) => {
    try {
      const response = await fetch(`/api/sales/${sale.id}`)
      const data = await response.json()
      
      if (data.success) {
        setSelectedSale(data.data)
        setShowDetail(true)
      }
    } catch (error) {
      console.error('Error fetching sale detail:', error)
    }
  }

  return (
    <AppLayout businessName="AgroInsumos" userName="Admin" userRole="admin">
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Ventas</h1>
            <p className="text-muted-foreground">
              Historial de transacciones
            </p>
          </div>
          <Button asChild>
            <a href="/pos">
              <Plus className="h-4 w-4 mr-2" />
              Nueva Venta
            </a>
          </Button>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ventas Hoy</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(todayTotal)}
              </div>
              <p className="text-xs text-muted-foreground">
                {todaySales.length} transacciones
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ventas Mes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(monthTotal)}
              </div>
              <p className="text-xs text-muted-foreground">
                {monthSales.length} transacciones
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ticket Promedio</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {sales.length > 0 ? formatCurrency(sales.reduce((sum, s) => sum + s.total, 0) / sales.length) : '$0'}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Ventas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {sales.length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por factura o cliente..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sales Table */}
        <Card>
          <CardHeader>
            <CardTitle>Historial de Ventas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-28rem)]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Factura</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Vendedor</TableHead>
                    <TableHead>Método Pago</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        Cargando...
                      </TableCell>
                    </TableRow>
                  ) : filteredSales.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <ShoppingCart className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                        <p>No hay ventas registradas</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSales.map((sale) => (
                      <TableRow key={sale.id}>
                        <TableCell className="font-medium">
                          {sale.invoiceNumber}
                        </TableCell>
                        <TableCell>
                          {formatDate(sale.saleDate, 'datetime')}
                        </TableCell>
                        <TableCell>
                          {sale.customerName || '-'}
                        </TableCell>
                        <TableCell>
                          {sale.user?.name || 'Sistema'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {sale.paymentMethod}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {formatCurrency(sale.total)}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={sale.status === 'COMPLETADA' ? 'default' : 'secondary'}
                            className={sale.status === 'COMPLETADA' ? 'bg-green-600' : ''}
                          >
                            {sale.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleViewDetail(sale)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Sale Detail Modal */}
        {showDetail && selectedSale && (
          <SaleDetailModal
            open={showDetail}
            onOpenChange={setShowDetail}
            sale={selectedSale}
          />
        )}
      </div>
    </AppLayout>
  )
}
