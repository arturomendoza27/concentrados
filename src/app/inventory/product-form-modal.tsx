'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { productSchema } from '@/lib/validators'
import { UnitType, BulkUnitType } from '@prisma/client'
import { toast } from 'sonner'

interface Category {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
  sku?: string | null
  barcode?: string | null
  description?: string | null
  categoryId?: string | null
  costPrice: number
  salePrice: number
  wholesalePrice?: number | null
  minPrice?: number | null
  unit: string
  unitName?: string | null
  unitWeight?: number | null
  allowBulk: boolean
  bulkUnit?: string | null
  currentStock: number
  minStock: number
  maxStock?: number | null
  location?: string | null
  isActive: boolean
}

interface ProductFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: Product | null
  categories: Category[]
  onSave: () => void
}

const UNIT_OPTIONS = [
  { value: 'UNIDAD', label: 'Unidad' },
  { value: 'KILOGRAMO', label: 'Kilogramo' },
  { value: 'GRAMO', label: 'Gramo' },
  { value: 'LIBRA', label: 'Libra' },
  { value: 'BULTO', label: 'Bulto' },
  { value: 'SACO', label: 'Saco' },
  { value: 'CAJA', label: 'Caja' },
]

const BULK_UNIT_OPTIONS = [
  { value: 'KILOGRAMO', label: 'Kilogramo' },
  { value: 'GRAMO', label: 'Gramo' },
  { value: 'LIBRA', label: 'Libra' },
]

export function ProductFormModal({
  open,
  onOpenChange,
  product,
  categories,
  onSave,
}: ProductFormModalProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    description: '',
    categoryId: '',
    costPrice: 0,
    salePrice: 0,
    wholesalePrice: '',
    unit: 'UNIDAD',
    allowBulk: false,
    bulkUnit: '',
    currentStock: 0,
    minStock: 5,
    location: '',
    isActive: true,
  })

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        sku: product.sku || '',
        barcode: product.barcode || '',
        description: product.description || '',
        categoryId: product.categoryId || '',
        costPrice: product.costPrice,
        salePrice: product.salePrice,
        wholesalePrice: product.wholesalePrice?.toString() || '',
        unit: product.unit,
        allowBulk: product.allowBulk,
        bulkUnit: product.bulkUnit || '',
        currentStock: product.currentStock,
        minStock: product.minStock,
        location: product.location || '',
        isActive: product.isActive,
      })
    } else {
      setFormData({
        name: '',
        sku: '',
        barcode: '',
        description: '',
        categoryId: '',
        costPrice: 0,
        salePrice: 0,
        wholesalePrice: '',
        unit: 'UNIDAD',
        allowBulk: false,
        bulkUnit: '',
        currentStock: 0,
        minStock: 5,
        location: '',
        isActive: true,
      })
    }
  }, [product])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const data = {
        name: formData.name,
        sku: formData.sku || null,
        barcode: formData.barcode || null,
        description: formData.description || null,
        categoryId: formData.categoryId || null,
        costPrice: Number(formData.costPrice),
        salePrice: Number(formData.salePrice),
        wholesalePrice: formData.wholesalePrice ? Number(formData.wholesalePrice) : null,
        unit: formData.unit as UnitType,
        allowBulk: formData.allowBulk,
        bulkUnit: formData.bulkUnit as BulkUnitType || null,
        currentStock: Number(formData.currentStock),
        minStock: Number(formData.minStock),
        location: formData.location || null,
        isActive: formData.isActive,
      }

      const url = product 
        ? `/api/products/${product.id}`
        : '/api/products'
      
      const response = await fetch(url, {
        method: product ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (result.success) {
        toast.success(product ? 'Producto actualizado' : 'Producto creado')
        onSave()
      } else {
        toast.error(result.error || 'Error al guardar')
      }
    } catch (error) {
      console.error('Error saving product:', error)
      toast.error('Error al guardar producto')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {product ? 'Editar Producto' : 'Nuevo Producto'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Nombre */}
            <div className="col-span-2">
              <Label htmlFor="name">Nombre *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            {/* SKU */}
            <div>
              <Label htmlFor="sku">SKU</Label>
              <Input
                id="sku"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              />
            </div>

            {/* Código de barras */}
            <div>
              <Label htmlFor="barcode">Código de barras</Label>
              <Input
                id="barcode"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
              />
            </div>

            {/* Categoría */}
            <div>
              <Label>Categoría</Label>
              <Select
                value={formData.categoryId}
                onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar categoría" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Unidad */}
            <div>
              <Label>Unidad</Label>
              <Select
                value={formData.unit}
                onValueChange={(value) => setFormData({ ...formData, unit: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNIT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Precio costo */}
            <div>
              <Label htmlFor="costPrice">Precio Costo *</Label>
              <Input
                id="costPrice"
                type="number"
                step="0.01"
                value={formData.costPrice}
                onChange={(e) => setFormData({ ...formData, costPrice: parseFloat(e.target.value) || 0 })}
                required
              />
            </div>

            {/* Precio venta */}
            <div>
              <Label htmlFor="salePrice">Precio Venta *</Label>
              <Input
                id="salePrice"
                type="number"
                step="0.01"
                value={formData.salePrice}
                onChange={(e) => setFormData({ ...formData, salePrice: parseFloat(e.target.value) || 0 })}
                required
              />
            </div>

            {/* Stock actual */}
            <div>
              <Label htmlFor="currentStock">Stock Actual</Label>
              <Input
                id="currentStock"
                type="number"
                step="0.01"
                value={formData.currentStock}
                onChange={(e) => setFormData({ ...formData, currentStock: parseFloat(e.target.value) || 0 })}
              />
            </div>

            {/* Stock mínimo */}
            <div>
              <Label htmlFor="minStock">Stock Mínimo</Label>
              <Input
                id="minStock"
                type="number"
                value={formData.minStock}
                onChange={(e) => setFormData({ ...formData, minStock: parseInt(e.target.value) || 0 })}
              />
            </div>

            {/* Venta a granel */}
            <div className="col-span-2 flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch
                  id="allowBulk"
                  checked={formData.allowBulk}
                  onCheckedChange={(checked) => setFormData({ ...formData, allowBulk: checked })}
                />
                <Label htmlFor="allowBulk">Permitir venta a granel</Label>
              </div>
              
              {formData.allowBulk && (
                <Select
                  value={formData.bulkUnit}
                  onValueChange={(value) => setFormData({ ...formData, bulkUnit: value })}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Unidad granel" />
                  </SelectTrigger>
                  <SelectContent>
                    {BULK_UNIT_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Ubicación */}
            <div className="col-span-2">
              <Label htmlFor="location">Ubicación en bodega</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Ej: Estante A, Fila 3"
              />
            </div>

            {/* Activo */}
            <div className="col-span-2 flex items-center gap-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
              <Label htmlFor="isActive">Producto activo</Label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
