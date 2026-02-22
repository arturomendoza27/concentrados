// ========================================
// Business Configuration Types
// ========================================

import { PrinterType } from '@prisma/client'

export interface BusinessConfig {
  id: string
  name: string
  logo?: string | null
  nit?: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  website?: string | null
  ticketHeader?: string | null
  ticketFooter?: string | null
  ticketWidth: number
  currency: string
  taxRate: number
  lowStockAlert: number
  createdAt: Date
  updatedAt: Date
}

export interface PrinterConfig {
  id: string
  name: string
  type: PrinterType
  width: number
  interface?: string | null
  ipAddress?: string | null
  port?: number | null
  isDefault: boolean
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface BusinessConfigFormData {
  name: string
  logo?: string
  nit?: string
  address?: string
  phone?: string
  email?: string
  website?: string
  ticketHeader?: string
  ticketFooter?: string
  ticketWidth: number
  currency: string
  taxRate: number
  lowStockAlert: number
}

export interface PrinterConfigFormData {
  name: string
  type: PrinterType
  width: number
  interface?: string
  ipAddress?: string
  port?: number
  isDefault: boolean
  isActive: boolean
}

export const PRINTER_TYPE_LABELS: Record<PrinterType, string> = {
  TERMICA58: 'Térmica 58mm',
  TERMICA80: 'Térmica 80mm',
  INYECCION: 'Inyección de tinta',
  LASER: 'Láser',
}

export const PRINTER_INTERFACE_OPTIONS = [
  { value: 'USB', label: 'USB' },
  { value: 'NETWORK', label: 'Red (IP)' },
  { value: 'BLUETOOTH', label: 'Bluetooth' },
  { value: 'SERIAL', label: 'Serial' },
]
