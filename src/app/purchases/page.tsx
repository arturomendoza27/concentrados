'use client'

import { useState, useEffect } from 'react'
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  Truck, 
  Plus, 
  Search, 
  Edit,
  Building2,
  Upload
} from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import { SupplierFormModal } from './supplier-form-modal'

interface Supplier {
  id: string
  name: string
  nit?: string | null
  contactName?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  isActive: boolean
}

interface Purchase {
  id: string
  invoiceNumber?: string | null
  purchaseDate: string
  total: number
  status: string
  supplier?: Supplier | null
}

export default function PurchasesPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showSupplierModal, setShowSupplierModal] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [suppliersRes, purchasesRes] = await Promise.all([
        fetch('/api/suppliers'),
        fetch('/api/purchases?limit=20'),
      ])
      
      const suppliersData = await suppliersRes.json()
      const purchasesData = await purchasesRes.json()
      
      if (suppliersData.success) setSuppliers(suppliersData.data)
      if (purchasesData.success) setPurchases(purchasesData.data)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.nit && s.nit.includes(search))
  )

  const handleEditSupplier = (supplier: Supplier) => {
    setEditingSupplier(supplier)
    setShowSupplierModal(true)
  }

  return (
    <AppLayout businessName="AgroInsumos" userName="Admin" userRole="admin">
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Compras</h1>
            <p className="text-muted-foreground">
              Gestión de proveedores y órdenes de compra
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <a href="/purchases/ocr">
                <Upload className="h-4 w-4 mr-2" />
                Cargar Factura
              </a>
            </Button>
            <Button onClick={() => {
              setEditingSupplier(null)
              setShowSupplierModal(true)
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Proveedor
            </Button>
          </div>
        </div>

        <Tabs defaultValue="suppliers" className="space-y-4">
          <TabsList>
            <TabsTrigger value="suppliers">Proveedores</TabsTrigger>
            <TabsTrigger value="history">Historial de Compras</TabsTrigger>
          </TabsList>

          <TabsContent value="suppliers" className="space-y-4">
            {/* Search */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar proveedor..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Suppliers Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {loading ? (
                <Card className="col-span-full">
                  <CardContent className="py-8 text-center">
                    Cargando...
                  </CardContent>
                </Card>
              ) : filteredSuppliers.length === 0 ? (
                <Card className="col-span-full">
                  <CardContent className="py-8 text-center">
                    <Building2 className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                    <p>No hay proveedores registrados</p>
                  </CardContent>
                </Card>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <Card key={supplier.id} className="cursor-pointer hover:border-primary/50" onClick={() => handleEditSupplier(supplier)}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg">{supplier.name}</CardTitle>
                        <Badge variant={supplier.isActive ? 'default' : 'secondary'}>
                          {supplier.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        {supplier.nit && <p>NIT: {supplier.nit}</p>}
                        {supplier.contactName && <p>Contacto: {supplier.contactName}</p>}
                        {supplier.phone && <p>Tel: {supplier.phone}</p>}
                        {supplier.email && <p>Email: {supplier.email}</p>}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Historial de Compras</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[calc(100vh-24rem)]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Factura</TableHead>
                        <TableHead>Proveedor</TableHead>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8">
                            Cargando...
                          </TableCell>
                        </TableRow>
                      ) : purchases.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8">
                            <Truck className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                            <p>No hay compras registradas</p>
                          </TableCell>
                        </TableRow>
                      ) : (
                        purchases.map((purchase) => (
                          <TableRow key={purchase.id}>
                            <TableCell className="font-medium">
                              {purchase.invoiceNumber || 'Sin factura'}
                            </TableCell>
                            <TableCell>
                              {purchase.supplier?.name || 'Sin proveedor'}
                            </TableCell>
                            <TableCell>
                              {formatDate(purchase.purchaseDate, 'short')}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{purchase.status}</Badge>
                            </TableCell>
                            <TableCell className="text-right font-bold">
                              {formatCurrency(purchase.total)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Supplier Modal */}
        {showSupplierModal && (
          <SupplierFormModal
            open={showSupplierModal}
            onOpenChange={setShowSupplierModal}
            supplier={editingSupplier}
            onSave={() => {
              setShowSupplierModal(false)
              fetchData()
            }}
          />
        )}
      </div>
    </AppLayout>
  )
}
