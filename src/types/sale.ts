// ========================================
// Sale Types
// ========================================

import { SaleStatus, PaymentMethod, BulkUnitType } from '@prisma/client'

export interface Sale {
  id: string
  invoiceNumber: string
  userId: string
  user?: { id: string; name: string }
  cashRegisterId?: string | null
  customerId?: string | null
  
  saleDate: Date
  
  subtotal: number
  tax: number
  discount: number
  total: number
  
  status: SaleStatus
  paymentMethod: PaymentMethod
  cashReceived?: number | null
  change?: number | null
  
  customerName?: string | null
  customerPhone?: string | null
  customerDoc?: string | null
  
  notes?: string | null
  
  createdAt: Date
  updatedAt: Date
  
  details?: SaleDetail[]
}

export interface SaleDetail {
  id: string
  saleId: string
  productId: string
  product?: { 
    id: string
    name: string
    sku?: string | null
    unit?: string
  }
  
  quantity: number
  unitPrice: number
  discount: number
  subtotal: number
  
  // Para granel
  isBulk: boolean
  bulkUnit?: BulkUnitType | null
  bulkWeight?: number | null
  
  notes?: string | null
}

export interface SaleFormData {
  customerName?: string
  customerPhone?: string
  customerDoc?: string
  paymentMethod: PaymentMethod
  cashReceived?: number
  discount?: number
  notes?: string
  details: SaleDetailFormData[]
}

export interface SaleDetailFormData {
  productId: string
  quantity: number
  unitPrice: number
  discount?: number
  isBulk?: boolean
  bulkUnit?: BulkUnitType
  bulkWeight?: number
  notes?: string
}

export interface CartItem {
  id: string
  productId: string
  product: {
    id: string
    name: string
    sku?: string | null
    salePrice: number
    costPrice: number
    unit: string
    currentStock: number
    allowBulk: boolean
    bulkUnit?: string | null
    unitWeight?: number | null
  }
  quantity: number
  unitPrice: number
  discount: number
  subtotal: number
  isBulk: boolean
  bulkUnit?: BulkUnitType
  bulkWeight?: number
  notes?: string
}

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  PENDIENTE: 'Pendiente',
  COMPLETADA: 'Completada',
  CANCELADA: 'Cancelada',
  DEVUELTA: 'Devuelta',
}
