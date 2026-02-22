// ========================================
// Inventory Types
// ========================================

import { MovementType } from '@prisma/client'

export interface InventoryMovement {
  id: string
  productId: string
  product?: {
    id: string
    name: string
    sku?: string | null
  }
  warehouseId?: string | null
  warehouse?: {
    id: string
    name: string
    code: string
  } | null
  
  type: MovementType
  quantity: number
  previousStock: number
  newStock: number
  
  unitCost?: number | null
  totalCost?: number | null
  
  referenceType?: string | null
  referenceId?: string | null
  
  reason?: string | null
  notes?: string | null
  
  userId?: string | null
  user?: {
    id: string
    name: string
  } | null
  
  createdAt: Date
}

export interface KardexEntry {
  date: Date
  type: MovementType
  reference?: string
  entries: {
    quantity: number
    unitCost: number
    totalCost: number
  } | null
  exits: {
    quantity: number
    unitCost: number
    totalCost: number
  } | null
  balance: {
    quantity: number
    unitCost: number
    totalCost: number
  }
}

export interface InventoryAdjustment {
  productId: string
  warehouseId?: string
  quantity: number
  type: 'INCREASE' | 'DECREASE'
  reason: string
  notes?: string
}

export interface StockAlert {
  id: string
  productId: string
  product: {
    id: string
    name: string
    sku?: string | null
    currentStock: number
    minStock: number
    category?: { name: string } | null
  }
  warehouseId?: string
  warehouse?: { name: string } | null
  currentStock: number
  minStock: number
  alertLevel: 'CRITICAL' | 'LOW' | 'WARNING'
}

export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  AJUSTE: 'Ajuste',
  TRANSFERENCIA: 'Transferencia',
  DEVOLUCION: 'Devolución',
  MERMA: 'Merma',
}

export const MOVEMENT_TYPE_COLORS: Record<MovementType, string> = {
  ENTRADA: 'text-green-600 bg-green-50',
  SALIDA: 'text-red-600 bg-red-50',
  AJUSTE: 'text-amber-600 bg-amber-50',
  TRANSFERENCIA: 'text-blue-600 bg-blue-50',
  DEVOLUCION: 'text-purple-600 bg-purple-50',
  MERMA: 'text-orange-600 bg-orange-50',
}
