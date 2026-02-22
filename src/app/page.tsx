'use client'

import { useState, useEffect } from 'react'
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  ShoppingCart, 
  Package, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  Users,
  Truck,
  BarChart3
} from "lucide-react"
import { formatCurrency, formatDate, formatPercentage } from "@/lib/utils/format"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'

interface DashboardData {
  salesToday: number
  salesYesterday: number
  salesGrowth: number
  transactionsToday: number
  transactionsPending: number
  productsInStock: number
  productsLowStock: number
  productsOutOfStock: number
  purchasesMonth: number
  profitMonth: number
  profitMargin: number
  recentSales: Array<{
    id: string
    invoiceNumber: string
    total: number
    saleDate: string
    paymentMethod: string
    user: { name: string }
  }>
  lowStockProducts: Array<{
    id: string
    name: string
    currentStock: number
    minStock: number
  }>
  salesByDay: Array<{
    date: string
    total: number
    count: number
  }>
  salesByCategory: Array<{
    name: string
    value: number
  }>
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [userName, setUserName] = useState('Usuario')
  const [businessName, setBusinessName] = useState('AgroInsumos')

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        // Try to fetch dashboard data from API
        const response = await fetch('/api/dashboard')
        if (response.ok) {
          const result = await response.json()
          if (result.success) {
            setData(result.data)
          }
        }
      } catch (error) {
        console.error('Error fetching dashboard:', error)
      } finally {
        setLoading(false)
      }
    }

    // Fetch user info
    const fetchUser = async () => {
      try {
        const response = await fetch('/api/auth/me')
        if (response.ok) {
          const result = await response.json()
          if (result.success && result.user) {
            setUserName(result.user.name)
          }
        }
      } catch (error) {
        console.error('Error fetching user:', error)
      }
    }

    // Fetch business config
    const fetchBusiness = async () => {
      try {
        const response = await fetch('/api/settings/business')
        if (response.ok) {
          const result = await response.json()
          if (result.success && result.data) {
            setBusinessName(result.data.name)
          }
        }
      } catch (error) {
        console.error('Error fetching business:', error)
      }
    }

    fetchDashboard()
    fetchUser()
    fetchBusiness()
  }, [])

  // Demo data if no API response
  const demoData: DashboardData = {
    salesToday: 12450000,
    salesYesterday: 10500000,
    salesGrowth: 18.6,
    transactionsToday: 23,
    transactionsPending: 0,
    productsInStock: 458,
    productsLowStock: 5,
    productsOutOfStock: 2,
    purchasesMonth: 35000000,
    profitMonth: 8500000,
    profitMargin: 24.5,
    recentSales: [
      { id: '1', invoiceNumber: 'V-001', total: 250000, saleDate: new Date().toISOString(), paymentMethod: 'EFECTIVO', user: { name: 'Juan' } },
      { id: '2', invoiceNumber: 'V-002', total: 180000, saleDate: new Date(Date.now() - 3600000).toISOString(), paymentMethod: 'TRANSFERENCIA', user: { name: 'Juan' } },
      { id: '3', invoiceNumber: 'V-003', total: 420000, saleDate: new Date(Date.now() - 7200000).toISOString(), paymentMethod: 'EFECTIVO', user: { name: 'Juan' } },
    ],
    lowStockProducts: [
      { id: '1', name: 'Concentrado Pollo Iniciador 40kg', currentStock: 5, minStock: 10 },
      { id: '2', name: 'Fertilizante NPK 15-15-15', currentStock: 8, minStock: 15 },
      { id: '3', name: 'Semillas de Maíz H-1', currentStock: 3, minStock: 10 },
    ],
    salesByDay: [
      { date: 'Lun', total: 8500000, count: 18 },
      { date: 'Mar', total: 9200000, count: 21 },
      { date: 'Mié', total: 7800000, count: 15 },
      { date: 'Jue', total: 10500000, count: 24 },
      { date: 'Vie', total: 12000000, count: 28 },
      { date: 'Sáb', total: 15000000, count: 35 },
      { date: 'Dom', total: 12450000, count: 23 },
    ],
    salesByCategory: [
      { name: 'Concentrados', value: 45 },
      { name: 'Aves', value: 25 },
      { name: 'Mascotas', value: 20 },
      { name: 'Veterinaria', value: 10 },
    ],
  }

  const displayData = data || demoData

  const COLORS = ['#22c55e', '#f59e0b', '#ec4899', '#3b82f6']

  return (
    <AppLayout businessName={businessName} userName={userName} userRole="admin">
      <div className="space-y-6 p-4 md:p-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Bienvenido, {userName}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <a href="/reports">
                <BarChart3 className="h-4 w-4 mr-2" />
                Reportes
              </a>
            </Button>
            <Button asChild>
              <a href="/pos">
                <ShoppingCart className="h-4 w-4 mr-2" />
                Abrir POS
              </a>
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ventas Hoy</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(displayData.salesToday)}</div>
              <div className="flex items-center text-xs text-muted-foreground mt-1">
                {displayData.salesGrowth >= 0 ? (
                  <ArrowUpRight className="h-3 w-3 text-green-500 mr-1" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 text-red-500 mr-1" />
                )}
                <span className={displayData.salesGrowth >= 0 ? 'text-green-500' : 'text-red-500'}>
                  {formatPercentage(Math.abs(displayData.salesGrowth))}
                </span>
                <span className="ml-1">vs ayer</span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Transacciones</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{displayData.transactionsToday}</div>
              <p className="text-xs text-muted-foreground">
                {displayData.transactionsPending > 0 
                  ? `${displayData.transactionsPending} pendientes`
                  : 'Todas completadas'}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Productos</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{displayData.productsInStock}</div>
              <div className="flex items-center gap-2 mt-1">
                {displayData.productsLowStock > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {displayData.productsLowStock} bajos
                  </Badge>
                )}
                {displayData.productsOutOfStock > 0 && (
                  <Badge variant="outline" className="text-xs text-destructive">
                    {displayData.productsOutOfStock} agotados
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ganancia Mes</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(displayData.profitMonth)}</div>
              <p className="text-xs text-muted-foreground">
                Margen: {formatPercentage(displayData.profitMargin)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Sales Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Ventas de la Semana</CardTitle>
              <CardDescription>Evolución de ventas diarias</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={displayData.salesByDay}>
                    <defs>
                      <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="date" className="text-xs" />
                    <YAxis className="text-xs" tickFormatter={(v) => `${v/1000000}M`} />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      labelStyle={{ color: 'hsl(var(--foreground))' }}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Area type="monotone" dataKey="total" stroke="#22c55e" fillOpacity={1} fill="url(#colorTotal)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Sales by Category */}
          <Card>
            <CardHeader>
              <CardTitle>Ventas por Categoría</CardTitle>
              <CardDescription>Distribución de ventas</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={displayData.salesByCategory}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {displayData.salesByCategory.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => `${value}%`}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                  {displayData.salesByCategory.map((cat, index) => (
                    <div key={cat.name} className="flex items-center gap-2">
                      <div 
                        className="h-3 w-3 rounded-full" 
                        style={{ backgroundColor: COLORS[index % COLORS.length] }} 
                      />
                      <span className="text-sm">{cat.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Activity and Alerts */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Recent Sales */}
          <Card>
            <CardHeader>
              <CardTitle>Ventas Recientes</CardTitle>
              <CardDescription>
                Últimas transacciones del día
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-64">
                <div className="space-y-3">
                  {displayData.recentSales.map((sale) => (
                    <div key={sale.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                      <div className="flex items-center gap-3">
                        <div className="rounded-full bg-green-500/10 p-2">
                          {sale.paymentMethod === 'EFECTIVO' ? (
                            <DollarSign className="h-4 w-4 text-green-500" />
                          ) : sale.paymentMethod === 'TRANSFERENCIA' ? (
                            <CreditCard className="h-4 w-4 text-blue-500" />
                          ) : (
                            <CreditCard className="h-4 w-4 text-purple-500" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{sale.invoiceNumber}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(sale.saleDate, 'time')} - {sale.user.name}
                          </p>
                        </div>
                      </div>
                      <div className="text-sm font-medium text-green-600">
                        {formatCurrency(sale.total)}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
          
          {/* Low Stock Alerts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Alertas de Inventario
              </CardTitle>
              <CardDescription>
                Productos con stock bajo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-64">
                <div className="space-y-3">
                  {displayData.lowStockProducts.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No hay alertas de stock</p>
                    </div>
                  ) : (
                    displayData.lowStockProducts.map((product) => (
                      <div key={product.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                        <div className="flex items-center gap-3">
                          <div className="rounded-full bg-destructive/10 p-2">
                            <AlertTriangle className="h-4 w-4 text-destructive" />
                          </div>
                          <div>
                            <p className="text-sm font-medium line-clamp-1">{product.name}</p>
                            <p className="text-xs text-muted-foreground">
                              Stock: {product.currentStock} / Mín: {product.minStock}
                            </p>
                          </div>
                        </div>
                        <div className="w-20">
                          <Progress 
                            value={(product.currentStock / product.minStock) * 100} 
                            className="h-2"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
              <Button variant="outline" className="w-full mt-4" asChild>
                <a href="/inventory?filter=low-stock">
                  Ver todos los productos
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Acciones Rápidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                <a href="/pos">
                  <ShoppingCart className="h-6 w-6" />
                  <span>Nueva Venta</span>
                </a>
              </Button>
              <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                <a href="/purchases/new">
                  <Truck className="h-6 w-6" />
                  <span>Nueva Compra</span>
                </a>
              </Button>
              <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                <a href="/inventory">
                  <Package className="h-6 w-6" />
                  <span>Inventario</span>
                </a>
              </Button>
              <Button variant="outline" className="h-20 flex-col gap-2" asChild>
                <a href="/reports">
                  <BarChart3 className="h-6 w-6" />
                  <span>Reportes</span>
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
