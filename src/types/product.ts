// ========================================
// Product Types
// ========================================

import { UnitType, BulkUnitType } from '@prisma/client'

export interface Category {
  id: string
  name: string
  description?: string | null
  color?: string | null
  icon?: string | null
  isActive: boolean
  sortOrder: number
  createdAt: Date
  updatedAt: Date
  productCount?: number
}

export interface Product {
  id: string
  sku?: string | null
  barcode?: string | null
  name: string
  description?: string | null
  categoryId?: string | null
  category?: Category | null
  imageUrl?: string | null
  
  // Precios
  costPrice: number
  salePrice: number
  wholesalePrice?: number | null
  minPrice?: number | null
  
  // Unidades y Granel
  unit: UnitType
  unitName?: string | null
  unitWeight?: number | null
  allowBulk: boolean
  bulkUnit?: BulkUnitType | null
  
  // Stock
  currentStock: number
  minStock: number
  maxStock?: number | null
  
  // Ubicación
  location?: string | null
  
  // Estado
  isActive: boolean
  isFeatured: boolean
  
  // Conversión
  parentProductId?: string | null
  conversionFactor?: number | null
  
  createdAt: Date
  updatedAt: Date
}

export interface ProductWithStock extends Product {
  stockByWarehouse?: StockByWarehouse[]
  isLowStock: boolean
  profitMargin: number
}

export interface StockByWarehouse {
  id: string
  productId: string
  warehouseId: string
  stock: number
  minStock: number
  warehouse?: Warehouse
}

export interface Warehouse {
  id: string
  name: string
  code: string
  location?: string | null
  isDefault: boolean
  isActive: boolean
}

// Form types
export interface ProductFormData {
  name: string
  sku?: string
  barcode?: string
  description?: string
  categoryId?: string
  costPrice: number
  salePrice: number
  wholesalePrice?: number
  minPrice?: number
  unit: UnitType
  unitName?: string
  unitWeight?: number
  allowBulk: boolean
  bulkUnit?: BulkUnitType
  currentStock: number
  minStock: number
  maxStock?: number
  location?: string
  isActive: boolean
  isFeatured: boolean
}

// Unit conversion helpers
export const UNIT_CONVERSIONS: Record<string, number> = {
  // Peso
  'KILOGRAMO_TO_GRAMO': 1000,
  'KILOGRAMO_TO_LIBRA': 2.20462,
  'LIBRA_TO_KILOGRAMO': 0.453592,
  'LIBRA_TO_GRAMO': 453.592,
  'GRAMO_TO_KILOGRAMO': 0.001,
  'GRAMO_TO_LIBRA': 0.00220462,
  // Volumen
  'LITRO_TO_MILILITRO': 1000,
  'MILILITRO_TO_LITRO': 0.001,
}

export function convertUnit(value: number, fromUnit: string, toUnit: string): number {
  const key = `${fromUnit.toUpperCase()}_TO_${toUnit.toUpperCase()}`
  const factor = UNIT_CONVERSIONS[key]
  if (factor === undefined) {
    throw new Error(`No se puede convertir de ${fromUnit} a ${toUnit}`)
  }
  return value * factor
}

export const UNIT_LABELS: Record<UnitType, string> = {
  UNIDAD: 'Unidad',
  KILOGRAMO: 'Kilogramo (kg)',
  GRAMO: 'Gramo (g)',
  LIBRA: 'Libra (lb)',
  LITRO: 'Litro (L)',
  MILILITRO: 'Mililitro (ml)',
  BULTO: 'Bulto',
  SACO: 'Saco',
  CAJA: 'Caja',
  PAQUETE: 'Paquete',
}

export const BULK_UNIT_LABELS: Record<BulkUnitType, string> = {
  KILOGRAMO: 'Kilogramo (kg)',
  GRAMO: 'Gramo (g)',
  LIBRA: 'Libra (lb)',
  LITRO: 'Litro (L)',
  MILILITRO: 'Mililitro (ml)',
}
