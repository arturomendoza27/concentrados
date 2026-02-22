// ========================================
// Purchase Types
// ========================================

import { PurchaseStatus, PaymentStatus, PaymentMethod } from '@prisma/client'

export interface Supplier {
  id: string
  name: string
  nit?: string | null
  contactName?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  city?: string | null
  website?: string | null
  notes?: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  purchaseCount?: number
  totalPurchased?: number
}

export interface Purchase {
  id: string
  invoiceNumber?: string | null
  supplierId?: string | null
  supplier?: Supplier | null
  userId: string
  user?: { id: string; name: string }
  
  purchaseDate: Date
  dueDate?: Date | null
  
  subtotal: number
  tax: number
  discount: number
  total: number
  
  status: PurchaseStatus
  paymentMethod?: PaymentMethod | null
  paymentStatus: PaymentStatus
  paidAt?: Date | null
  
  ocrSourceId?: string | null
  ocrConfidence?: number | null
  
  notes?: string | null
  createdAt: Date
  updatedAt: Date
  
  details?: PurchaseDetail[]
}

export interface PurchaseDetail {
  id: string
  purchaseId: string
  productId: string
  product?: { id: string; name: string; sku?: string | null }
  
  quantity: number
  unitPrice: number
  discount: number
  subtotal: number
  receivedQty?: number | null
  
  notes?: string | null
}

export interface PurchaseFormData {
  invoiceNumber?: string
  supplierId?: string
  purchaseDate: Date
  dueDate?: Date
  paymentMethod?: PaymentMethod
  notes?: string
  details: PurchaseDetailFormData[]
}

export interface PurchaseDetailFormData {
  productId: string
  quantity: number
  unitPrice: number
  discount?: number
  receivedQty?: number
  notes?: string
}

export const PURCHASE_STATUS_LABELS: Record<PurchaseStatus, string> = {
  PENDIENTE: 'Pendiente',
  RECIBIDA: 'Recibida',
  PARCIAL: 'Parcial',
  CANCELADA: 'Cancelada',
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDIENTE: 'Pendiente',
  PAGADA: 'Pagada',
  PARCIAL: 'Parcial',
  CANCELADA: 'Cancelada',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  TARJETA: 'Tarjeta',
  CHEQUE: 'Cheque',
  CREDITO: 'Crédito',
  MIXTO: 'Mixto',
}
