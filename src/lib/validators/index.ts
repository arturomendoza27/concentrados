// ========================================
// Validation Schemas (Zod)
// ========================================

import { z } from 'zod'
import { UnitType, BulkUnitType, PaymentMethod, Role } from '@prisma/client'

// Auth schemas
export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
})

export const registerSchema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  role: z.nativeEnum(Role).optional(),
})

// Product schemas
export const productSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  costPrice: z.number().min(0, 'El precio de costo no puede ser negativo'),
  salePrice: z.number().min(0, 'El precio de venta no puede ser negativo'),
  wholesalePrice: z.number().optional(),
  minPrice: z.number().optional(),
  unit: z.nativeEnum(UnitType),
  unitName: z.string().optional(),
  unitWeight: z.number().optional(),
  allowBulk: z.boolean().optional(),
  bulkUnit: z.nativeEnum(BulkUnitType).optional(),
  currentStock: z.number().min(0, 'El stock no puede ser negativo'),
  minStock: z.number().min(0, 'El stock mínimo no puede ser negativo'),
  maxStock: z.number().optional(),
  location: z.string().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
})

export const categorySchema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  description: z.string().optional(),
  color: z.string().optional(),
  icon: z.string().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().optional(),
})

// Purchase schemas
export const purchaseDetailSchema = z.object({
  productId: z.string().min(1, 'El producto es requerido'),
  quantity: z.number().positive('La cantidad debe ser positiva'),
  unitPrice: z.number().min(0, 'El precio no puede ser negativo'),
  discount: z.number().optional(),
  receivedQty: z.number().optional(),
  notes: z.string().optional(),
})

export const purchaseSchema = z.object({
  invoiceNumber: z.string().optional(),
  supplierId: z.string().optional(),
  purchaseDate: z.coerce.date(),
  dueDate: z.coerce.date().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  notes: z.string().optional(),
  details: z.array(purchaseDetailSchema).min(1, 'Debe agregar al menos un producto'),
})

// Sale schemas
export const saleDetailSchema = z.object({
  productId: z.string().min(1, 'El producto es requerido'),
  quantity: z.number().positive('La cantidad debe ser positiva'),
  unitPrice: z.number().min(0, 'El precio no puede ser negativo'),
  discount: z.number().optional(),
  isBulk: z.boolean().optional(),
  bulkUnit: z.nativeEnum(BulkUnitType).optional(),
  bulkWeight: z.number().optional(),
  notes: z.string().optional(),
})

export const saleSchema = z.object({
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  customerDoc: z.string().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod),
  cashReceived: z.number().optional(),
  discount: z.number().optional(),
  notes: z.string().optional(),
  details: z.array(saleDetailSchema).min(1, 'Debe agregar al menos un producto'),
})

// Supplier schema
export const supplierSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  nit: z.string().optional(),
  contactName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  website: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().optional(),
})

// Cash register schema
export const openCashRegisterSchema = z.object({
  openingBalance: z.number().min(0, 'El saldo inicial no puede ser negativo'),
  name: z.string().optional(),
  notes: z.string().optional(),
})

export const closeCashRegisterSchema = z.object({
  actualBalance: z.number().min(0, 'El saldo actual no puede ser negativo'),
  notes: z.string().optional(),
})

// Inventory adjustment schema
export const inventoryAdjustmentSchema = z.object({
  productId: z.string().min(1, 'El producto es requerido'),
  warehouseId: z.string().optional(),
  quantity: z.number().positive('La cantidad debe ser positiva'),
  type: z.enum(['INCREASE', 'DECREASE']),
  reason: z.string().min(1, 'La razón es requerida'),
  notes: z.string().optional(),
})

// Business config schema
export const businessConfigSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  logo: z.string().optional(),
  nit: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  website: z.string().optional(),
  ticketHeader: z.string().optional(),
  ticketFooter: z.string().optional(),
  ticketWidth: z.number().min(58).max(80),
  currency: z.string().default('COP'),
  taxRate: z.number().min(0).max(100),
  lowStockAlert: z.number().min(0),
})

// Type exports
export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type ProductInput = z.infer<typeof productSchema>
export type CategoryInput = z.infer<typeof categorySchema>
export type PurchaseInput = z.infer<typeof purchaseSchema>
export type PurchaseDetailInput = z.infer<typeof purchaseDetailSchema>
export type SaleInput = z.infer<typeof saleSchema>
export type SaleDetailInput = z.infer<typeof saleDetailSchema>
export type SupplierInput = z.infer<typeof supplierSchema>
export type OpenCashRegisterInput = z.infer<typeof openCashRegisterSchema>
export type CloseCashRegisterInput = z.infer<typeof closeCashRegisterSchema>
export type InventoryAdjustmentInput = z.infer<typeof inventoryAdjustmentSchema>
export type BusinessConfigInput = z.infer<typeof businessConfigSchema>
