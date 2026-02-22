// ========================================
// Calculation Utilities
// ========================================

/**
 * Calculate subtotal from quantity and unit price
 */
export function calculateSubtotal(quantity: number, unitPrice: number): number {
  return Math.round(quantity * unitPrice * 100) / 100
}

/**
 * Calculate tax amount
 */
export function calculateTax(subtotal: number, taxRate: number = 0): number {
  return Math.round(subtotal * (taxRate / 100) * 100) / 100
}

/**
 * Calculate total
 */
export function calculateTotal(
  subtotal: number,
  tax: number = 0,
  discount: number = 0
): number {
  return Math.round((subtotal + tax - discount) * 100) / 100
}

/**
 * Calculate profit margin percentage
 */
export function calculateProfitMargin(costPrice: number, salePrice: number): number {
  if (costPrice === 0) return 0
  return Math.round(((salePrice - costPrice) / costPrice) * 100 * 100) / 100
}

/**
 * Calculate profit amount
 */
export function calculateProfit(costPrice: number, salePrice: number, quantity: number = 1): number {
  return Math.round((salePrice - costPrice) * quantity * 100) / 100
}

/**
 * Calculate average cost (weighted average)
 */
export function calculateAverageCost(
  currentStock: number,
  currentCost: number,
  newQuantity: number,
  newCost: number
): number {
  const totalQuantity = currentStock + newQuantity
  if (totalQuantity === 0) return 0
  
  const totalValue = (currentStock * currentCost) + (newQuantity * newCost)
  return Math.round((totalValue / totalQuantity) * 100) / 100
}

/**
 * Calculate change for cash payment
 */
export function calculateChange(total: number, cashReceived: number): number {
  if (cashReceived < total) return 0
  return Math.round((cashReceived - total) * 100) / 100
}

/**
 * Calculate total for a list of items
 */
export interface CalculableItem {
  quantity: number
  unitPrice: number
  discount?: number
}

export function calculateItemsTotal(items: CalculableItem[]): {
  subtotal: number
  discount: number
  total: number
} {
  let subtotal = 0
  let discount = 0
  
  for (const item of items) {
    const itemSubtotal = calculateSubtotal(item.quantity, item.unitPrice)
    subtotal += itemSubtotal
    if (item.discount) {
      discount += item.discount
    }
  }
  
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discount: Math.round(discount * 100) / 100,
    total: Math.round((subtotal - discount) * 100) / 100,
  }
}

/**
 * Calculate inventory value
 */
export function calculateInventoryValue(
  items: { stock: number; costPrice: number }[]
): { totalCost: number; totalValue: number } {
  let totalCost = 0
  let totalValue = 0
  
  for (const item of items) {
    totalCost += item.stock * item.costPrice
    // Assuming salePrice would be used for totalValue
  }
  
  return {
    totalCost: Math.round(totalCost * 100) / 100,
    totalValue: Math.round(totalValue * 100) / 100,
  }
}

/**
 * Calculate percentage change
 */
export function calculatePercentageChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 100 * 100) / 100
}

/**
 * Round to 2 decimal places
 */
export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Calculate bulk price based on weight and unit price per kg
 */
export function calculateBulkPrice(
  weight: number,
  pricePerKg: number,
  unit: 'KILOGRAMO' | 'GRAMO' | 'LIBRA' = 'KILOGRAMO'
): number {
  let weightInKg = weight
  
  if (unit === 'GRAMO') {
    weightInKg = weight / 1000
  } else if (unit === 'LIBRA') {
    weightInKg = weight * 0.453592
  }
  
  return Math.round(weightInKg * pricePerKg * 100) / 100
}
