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
import { supplierSchema } from '@/lib/validators'
import { toast } from 'sonner'

interface Supplier {
  id: string
  name: string
  nit?: string | null
  contactName?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  city?: string | null
  notes?: string | null
  isActive: boolean
}

interface SupplierFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  supplier: Supplier | null
  onSave: () => void
}

export function SupplierFormModal({
  open,
  onOpenChange,
  supplier,
  onSave,
}: SupplierFormModalProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    nit: '',
    contactName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    notes: '',
    isActive: true,
  })

  useEffect(() => {
    if (supplier) {
      setFormData({
        name: supplier.name,
        nit: supplier.nit || '',
        contactName: supplier.contactName || '',
        phone: supplier.phone || '',
        email: supplier.email || '',
        address: supplier.address || '',
        city: supplier.city || '',
        notes: supplier.notes || '',
        isActive: supplier.isActive,
      })
    } else {
      setFormData({
        name: '',
        nit: '',
        contactName: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        notes: '',
        isActive: true,
      })
    }
  }, [supplier])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const data = {
        name: formData.name,
        nit: formData.nit || null,
        contactName: formData.contactName || null,
        phone: formData.phone || null,
        email: formData.email || null,
        address: formData.address || null,
        city: formData.city || null,
        notes: formData.notes || null,
        isActive: formData.isActive,
      }

      const url = supplier 
        ? `/api/suppliers/${supplier.id}`
        : '/api/suppliers'
      
      const response = await fetch(url, {
        method: supplier ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (result.success) {
        toast.success(supplier ? 'Proveedor actualizado' : 'Proveedor creado')
        onSave()
      } else {
        toast.error(result.error || 'Error al guardar')
      }
    } catch (error) {
      console.error('Error saving supplier:', error)
      toast.error('Error al guardar proveedor')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {supplier ? 'Editar Proveedor' : 'Nuevo Proveedor'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Nombre *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div>
            <Label htmlFor="nit">NIT</Label>
            <Input
              id="nit"
              value={formData.nit}
              onChange={(e) => setFormData({ ...formData, nit: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="contactName">Nombre de contacto</Label>
            <Input
              id="contactName"
              value={formData.contactName}
              onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">Teléfono</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="city">Ciudad</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="address">Dirección</Label>
            <Input
              id="address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
            />
            <Label htmlFor="isActive">Proveedor activo</Label>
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
