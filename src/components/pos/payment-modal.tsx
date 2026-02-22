'use client'

import { useState, useEffect } from 'react'
import { usePOSStore } from '@/stores/pos-store'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  Banknote, 
  CreditCard, 
  Smartphone, 
  Check,
  Receipt,
  Printer,
  X
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils/format'
import { PaymentMethod } from '@prisma/client'
import { InlineKeypad } from './numeric-keypad'
import { toast } from 'sonner'

interface PaymentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onComplete: (saleId: string) => void
}

export function PaymentModal({ open, onOpenChange, onComplete }: PaymentModalProps) {
  const [step, setStep] = useState<'payment' | 'cash' | 'processing' | 'receipt'>('payment')
  const [cashReceived, setCashReceived] = useState(0)
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('EFECTIVO')
  const [saleId, setSaleId] = useState<string | null>(null)
  
  const {
    cart,
    customerName,
    customerPhone,
    notes,
    discount,
    getCartTotal,
    getChange,
    setPaymentMethod,
    setIsProcessing,
    isProcessing,
  } = usePOSStore()

  const { subtotal, total } = getCartTotal()
  const change = getChange()

  useEffect(() => {
    if (open) {
      setStep('payment')
      setCashReceived(0)
      setSelectedMethod('EFECTIVO')
      setSaleId(null)
    }
  }, [open])

  const handleMethodSelect = (method: PaymentMethod) => {
    setSelectedMethod(method)
    setPaymentMethod(method)
    
    if (method === 'EFECTIVO') {
      setStep('cash')
      setCashReceived(Math.ceil(total / 1000) * 1000) // Suggest rounded amount
    } else {
      processPayment(method, total)
    }
  }

  const processPayment = async (method: PaymentMethod, amount: number) => {
    setStep('processing')
    setIsProcessing(true)

    try {
      const response = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: method,
          cashReceived: method === 'EFECTIVO' ? amount : null,
          discount,
          customerName,
          customerPhone,
          notes,
          details: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            isBulk: item.isBulk,
            bulkUnit: item.bulkUnit,
            bulkWeight: item.bulkWeight,
          })),
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSaleId(data.data.id)
        setStep('receipt')
        toast.success('Venta procesada correctamente')
      } else {
        toast.error(data.error || 'Error al procesar venta')
        setStep('payment')
      }
    } catch (error) {
      console.error('Payment error:', error)
      toast.error('Error al procesar pago')
      setStep('payment')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleCashConfirm = () => {
    if (cashReceived < total) {
      toast.error('El monto recibido es menor al total')
      return
    }
    processPayment('EFECTIVO', cashReceived)
  }

  const handlePrint = async () => {
    // Print ticket logic
    if (saleId) {
      try {
        const response = await fetch(`/api/sales/${saleId}/ticket`)
        if (response.ok) {
          const blob = await response.blob()
          const url = URL.createObjectURL(blob)
          const printWindow = window.open(url, '_blank')
          if (printWindow) {
            printWindow.print()
          }
        }
      } catch (error) {
        console.error('Print error:', error)
        toast.error('Error al imprimir ticket')
      }
    }
  }

  const handleComplete = () => {
    if (saleId) {
      onComplete(saleId)
    }
  }

  const paymentMethods = [
    { method: 'EFECTIVO' as PaymentMethod, icon: Banknote, label: 'Efectivo', color: 'text-green-600' },
    { method: 'TRANSFERENCIA' as PaymentMethod, icon: Smartphone, label: 'Transferencia', color: 'text-blue-600' },
    { method: 'TARJETA' as PaymentMethod, icon: CreditCard, label: 'Tarjeta', color: 'text-purple-600' },
  ]

  const quickAmounts = [
    Math.ceil(total / 1000) * 1000,
    Math.ceil(total / 5000) * 5000,
    Math.ceil(total / 10000) * 10000,
    Math.ceil(total / 20000) * 20000,
  ].filter((v, i, a) => a.indexOf(v) === i && v >= total)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0">
        {step === 'payment' && (
          <>
            <DialogHeader className="p-4 border-b">
              <DialogTitle className="text-center">Seleccionar Método de Pago</DialogTitle>
            </DialogHeader>
            <div className="p-4 space-y-4">
              {/* Total */}
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Total a cobrar</p>
                <p className="text-4xl font-bold">{formatCurrency(total)}</p>
              </div>

              {/* Payment Methods */}
              <div className="grid grid-cols-3 gap-3">
                {paymentMethods.map(({ method, icon: Icon, label, color }) => (
                  <Button
                    key={method}
                    variant="outline"
                    className={`h-20 flex-col gap-2 touch-manipulation ${
                      selectedMethod === method ? 'border-primary border-2' : ''
                    }`}
                    onClick={() => handleMethodSelect(method)}
                  >
                    <Icon className={`h-8 w-8 ${color}`} />
                    <span className="text-sm">{label}</span>
                  </Button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 'cash' && (
          <>
            <DialogHeader className="p-4 border-b">
              <DialogTitle className="text-center">Pago en Efectivo</DialogTitle>
            </DialogHeader>
            <div className="p-4 space-y-4">
              {/* Total */}
              <div className="text-center p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-2xl font-bold">{formatCurrency(total)}</p>
              </div>

              {/* Quick Amounts */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {quickAmounts.slice(0, 4).map((amount) => (
                  <Button
                    key={amount}
                    variant={cashReceived === amount ? 'default' : 'outline'}
                    size="sm"
                    className="touch-manipulation whitespace-nowrap"
                    onClick={() => setCashReceived(amount)}
                  >
                    {formatCurrency(amount)}
                  </Button>
                ))}
              </div>

              {/* Keypad */}
              <InlineKeypad
                value={cashReceived}
                onChange={setCashReceived}
                decimalPlaces={0}
              />

              {/* Change */}
              {cashReceived >= total && (
                <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg text-center">
                  <p className="text-sm text-muted-foreground">Cambio</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatCurrency(cashReceived - total)}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-12 touch-manipulation"
                  onClick={() => setStep('payment')}
                >
                  <X className="h-4 w-4 mr-2" />
                  Atrás
                </Button>
                <Button
                  className="h-12 touch-manipulation"
                  disabled={cashReceived < total}
                  onClick={handleCashConfirm}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Confirmar
                </Button>
              </div>
            </div>
          </>
        )}

        {step === 'processing' && (
          <div className="p-8 text-center">
            <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-lg font-medium">Procesando pago...</p>
          </div>
        )}

        {step === 'receipt' && (
          <>
            <DialogHeader className="p-4 border-b">
              <DialogTitle className="text-center flex items-center justify-center gap-2">
                <Check className="h-6 w-6 text-green-600" />
                Venta Completada
              </DialogTitle>
            </DialogHeader>
            <div className="p-4 space-y-4">
              {/* Summary */}
              <div className="text-center p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                <p className="text-sm text-muted-foreground">Total cobrado</p>
                <p className="text-3xl font-bold text-green-600">
                  {formatCurrency(total)}
                </p>
                {selectedMethod === 'EFECTIVO' && cashReceived > total && (
                  <p className="text-sm mt-2">
                    Cambio: <strong>{formatCurrency(cashReceived - total)}</strong>
                  </p>
                )}
              </div>

              {/* Cart Summary */}
              <ScrollArea className="h-40 border rounded-lg p-2">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between py-1 text-sm">
                    <span>{item.product.name} × {item.quantity}</span>
                    <span>{formatCurrency(item.subtotal)}</span>
                  </div>
                ))}
              </ScrollArea>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-12 touch-manipulation"
                  onClick={handlePrint}
                >
                  <Printer className="h-4 w-4 mr-2" />
                  Imprimir
                </Button>
                <Button
                  className="h-12 touch-manipulation"
                  onClick={handleComplete}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Nueva Venta
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
