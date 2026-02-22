// ========================================
// Cash Register Types
// ========================================

import { CashRegisterStatus, PaymentMethod } from '@prisma/client'

export interface CashRegister {
  id: string
  userId: string
  user?: { id: string; name: string }
  name?: string | null
  
  openingBalance: number
  closingBalance?: number | null
  
  openedAt: Date
  closedAt?: Date | null
  
  status: CashRegisterStatus
  
  totalSales: number
  totalCash: number
  totalCard: number
  totalTransfer: number
  totalExpenses: number
  
  notes?: string | null
}

export interface CashRegisterSummary {
  id: string
  openedAt: Date
  closedAt?: Date | null
  status: CashRegisterStatus
  
  openingBalance: number
  expectedBalance: number
  actualBalance?: number
  difference?: number
  
  salesCount: number
  totalSales: number
  
  byPaymentMethod: {
    method: PaymentMethod
    count: number
    total: number
  }[]
  
  expenses: {
    total: number
    count: number
  }
}

export interface OpenCashRegisterData {
  openingBalance: number
  name?: string
  notes?: string
}

export interface CloseCashRegisterData {
  actualBalance: number
  notes?: string
}

export const CASH_REGISTER_STATUS_LABELS: Record<CashRegisterStatus, string> = {
  ABIERTA: 'Abierta',
  CERRADA: 'Cerrada',
  CUADRADA: 'Cuadrada',
}
