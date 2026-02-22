'use client'

import { useState, useMemo } from 'react'
import { POSProduct } from '@/stores/pos-store'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Scale, Plus, Minus, Check, X } from 'lucide-react'
import { formatCurrency, formatWeight } from '@/lib/utils/format'
import { BulkUnitType } from '@prisma/client'
import { InlineKeypad } from './numeric-keypad'

interface BulkSaleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: POSProduct
  onConfirm: (quantity: number, weight: number, unit: BulkUnitType, price: number) => void
}

export function BulkSaleModal({
  open,
  onOpenChange,
  product,
  onConfirm,
}: BulkSaleModalProps) {
  const [weight, setWeight] = useState(0)
  const [selectedUnit, setSelectedUnit] = useState<BulkUnitType>(
    product.bulkUnit || BulkUnitType.KILOGRAMO
  )
  const [customPrice, setCustomPrice] = useState(product.salePrice)
  const [useCustomPrice, setUseCustomPrice] = useState(false)
  const [activeKeypad, setActiveKeypad] = useState<'weight' | 'price'>('weight')

  // Conversion rates to kg
  const toKg: Record<BulkUnitType, number> = {
    KILOGRAMO: 1,
    GRAMO: 0.001,
    LIBRA: 0.453592,
    LITRO: 1,
    MILILITRO: 0.001,
  }

  const weightInKg = useMemo(() => {
    return weight * toKg[selectedUnit]
  }, [weight, selectedUnit])

  const pricePerKg = useMemo(() => {
    return useCustomPrice ? customPrice : product.salePrice
  }, [useCustomPrice, customPrice, product.salePrice])

  const total = useMemo(() => {
    return Math.round(weightInKg * pricePerKg * 100) / 100
  }, [weightInKg, pricePerKg])

  const availableUnits: BulkUnitType[] = product.bulkUnit 
    ? [product.bulkUnit]
    : [BulkUnitType.KILOGRAMO, BulkUnitType.GRAMO, BulkUnitType.LIBRA]

  const handleConfirm = () => {
    if (weight <= 0) return
    
    // Calculate quantity based on weight
    const quantity = weightInKg // Store quantity as kg equivalent
    
    onConfirm(quantity, weight, selectedUnit, total)
    
    // Reset
    setWeight(0)
    setCustomPrice(product.salePrice)
    setUseCustomPrice(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="text-center flex items-center justify-center gap-2">
            <Scale className="h-5 w-5" />
            Venta a Granel
          </DialogTitle>
        </DialogHeader>
        
        <div className="p-4 space-y-4">
          {/* Product Info */}
          <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
            <div className="flex-1">
              <p className="font-medium">{product.name}</p>
              <p className="text-sm text-muted-foreground">
                Precio: {formatCurrency(product.salePrice)}/kg
              </p>
            </div>
            <Badge variant="secondary">
              Stock: {product.currentStock} kg
            </Badge>
          </div>

          {/* Unit Selection */}
          <div className="space-y-2">
            <Label>Unidad de venta</Label>
            <div className="flex gap-2">
              {availableUnits.map((unit) => (
                <Button
                  key={unit}
                  variant={selectedUnit === unit ? 'default' : 'outline'}
                  size="sm"
                  className="touch-manipulation"
                  onClick={() => setSelectedUnit(unit)}
                >
                  {unit === BulkUnitType.KILOGRAMO && 'Kilogramo (kg)'}
                  {unit === BulkUnitType.GRAMO && 'Gramo (g)'}
                  {unit === BulkUnitType.LIBRA && 'Libra (lb)'}
                  {unit === BulkUnitType.LITRO && 'Litro (L)'}
                  {unit === BulkUnitType.MILILITRO && 'Mililitro (ml)'}
                </Button>
              ))}
            </div>
          </div>

          {/* Weight Input */}
          <div className="space-y-2">
            <Label>Peso/Cantidad</Label>
            <div
              className={`p-1 rounded-lg border-2 transition-colors ${
                activeKeypad === 'weight' ? 'border-primary' : 'border-transparent'
              }`}
              onClick={() => setActiveKeypad('weight')}
            >
              <InlineKeypad
                value={weight}
                onChange={setWeight}
                decimalPlaces={selectedUnit === BulkUnitType.GRAMO ? 0 : 3}
              />
            </div>
          </div>

          {/* Price Override */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Precio total</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setUseCustomPrice(!useCustomPrice)}
              >
                {useCustomPrice ? 'Usar precio por kg' : 'Editar precio'}
              </Button>
            </div>
            
            {useCustomPrice ? (
              <div
                className={`p-1 rounded-lg border-2 transition-colors ${
                  activeKeypad === 'price' ? 'border-primary' : 'border-transparent'
                }`}
                onClick={() => setActiveKeypad('price')}
              >
                <InlineKeypad
                  value={customPrice}
                  onChange={setCustomPrice}
                  decimalPlaces={0}
                />
              </div>
            ) : (
              <div className="p-4 bg-muted rounded-lg text-center">
                <p className="text-sm text-muted-foreground">Total calculado</p>
                <p className="text-2xl font-bold">{formatCurrency(total)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatWeight(weight, selectedUnit.toLowerCase())} × {formatCurrency(pricePerKg)}/kg
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-12 touch-manipulation"
              onClick={() => onOpenChange(false)}
            >
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button
              className="h-12 touch-manipulation"
              disabled={weight <= 0}
              onClick={handleConfirm}
            >
              <Check className="h-4 w-4 mr-2" />
              Agregar {formatCurrency(total)}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
