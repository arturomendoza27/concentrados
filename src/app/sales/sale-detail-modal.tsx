'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatCurrency, formatDate } from '@/lib/utils/format'
import { Printer, Download } from 'lucide-react'

interface SaleDetail {
  id: string
  invoiceNumber: string
  saleDate: string
  total: number
  subtotal: number
  tax: number
  discount: number
  status: string
  paymentMethod: string
  cashReceived?: number | null
  change?: number | null
  customerName?: string | null
  customerPhone?: string | null
  user?: { name: string } | null
  details: Array<{
    id: string
    productId: string
    product?: { name: string }
    quantity: number
    unitPrice: number
    discount: number
    subtotal: number
    isBulk: boolean
    bulkWeight?: number | null
    bulkUnit?: string | null
  }>
}

interface SaleDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sale: SaleDetail
}

export function SaleDetailModal({
  open,
  onOpenChange,
  sale,
}: SaleDetailModalProps) {
  const handlePrint = () => {
    window.open(`/api/sales/${sale.id}/ticket`, '_blank')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Factura {sale.invoiceNumber}</span>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Imprimir
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Fecha</p>
              <p className="font-medium">{formatDate(sale.saleDate, 'datetime')}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Vendedor</p>
              <p className="font-medium">{sale.user?.name || 'Sistema'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Método de pago</p>
              <Badge variant="outline">{sale.paymentMethod}</Badge>
            </div>
            <div>
              <p className="text-muted-foreground">Estado</p>
              <Badge 
                variant={sale.status === 'COMPLETADA' ? 'default' : 'secondary'}
                className={sale.status === 'COMPLETADA' ? 'bg-green-600' : ''}
              >
                {sale.status}
              </Badge>
            </div>
            {sale.customerName && (
              <div className="col-span-2">
                <p className="text-muted-foreground">Cliente</p>
                <p className="font-medium">{sale.customerName}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Products */}
          <div className="space-y-2">
            <p className="font-medium">Productos</p>
            {sale.details?.map((detail) => (
              <div key={detail.id} className="flex justify-between text-sm">
                <div>
                  <p>{detail.product?.name || 'Desconocido'}</p>
                  <p className="text-xs text-muted-foreground">
                    {detail.quantity} x {formatCurrency(detail.unitPrice)}
                    {detail.isBulk && detail.bulkWeight && (
                      <span className="ml-2">({detail.bulkWeight} {detail.bulkUnit})</span>
                    )}
                  </p>
                </div>
                <p className="font-medium">{formatCurrency(detail.subtotal)}</p>
              </div>
            ))}
          </div>

          <Separator />

          {/* Totals */}
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-sm text-red-600">
                <span>Descuento</span>
                <span>-{formatCurrency(sale.discount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span>{formatCurrency(sale.total)}</span>
            </div>
          </div>

          {/* Payment details */}
          {sale.cashReceived && (
            <div className="bg-muted p-3 rounded-lg text-sm space-y-1">
              <div className="flex justify-between">
                <span>Efectivo recibido</span>
                <span>{formatCurrency(sale.cashReceived)}</span>
              </div>
              {sale.change && sale.change > 0 && (
                <div className="flex justify-between font-medium">
                  <span>Cambio</span>
                  <span>{formatCurrency(sale.change)}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
