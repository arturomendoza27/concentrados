// ========================================
// Report Types
// ========================================

export interface DashboardMetrics {
  salesToday: number
  salesYesterday: number
  salesGrowth: number
  
  transactionsToday: number
  transactionsPending: number
  
  productsInStock: number
  productsLowStock: number
  productsOutOfStock: number
  
  purchasesMonth: number
  profitMonth: number
  profitMargin: number
}

export interface SalesReport {
  period: string
  totalSales: number
  totalTransactions: number
  averageTicket: number
  byPaymentMethod: {
    method: string
    total: number
    count: number
  }[]
  byHour: {
    hour: number
    total: number
    count: number
  }[]
  byDay: {
    date: string
    total: number
    count: number
  }[]
  topProducts: {
    productId: string
    productName: string
    quantity: number
    total: number
  }[]
  topCategories: {
    categoryId: string
    categoryName: string
    total: number
    count: number
  }[]
}

export interface PurchasesReport {
  period: string
  totalPurchases: number
  totalOrders: number
  bySupplier: {
    supplierId: string
    supplierName: string
    total: number
    count: number
  }[]
  byDay: {
    date: string
    total: number
    count: number
  }[]
  topProducts: {
    productId: string
    productName: string
    quantity: number
    total: number
  }[]
}

export interface InventoryReport {
  totalProducts: number
  totalValue: number
  totalCost: number
  potentialProfit: number
  
  byCategory: {
    categoryId: string
    categoryName: string
    productCount: number
    totalValue: number
    totalCost: number
  }[]
  
  lowStock: {
    productId: string
    productName: string
    currentStock: number
    minStock: number
    costValue: number
  }[]
  
  movements: {
    type: string
    count: number
    totalValue: number
  }[]
}

export interface ProfitReport {
  period: string
  totalRevenue: number
  totalCost: number
  grossProfit: number
  grossMargin: number
  
  expenses: number
  netProfit: number
  netMargin: number
  
  byProduct: {
    productId: string
    productName: string
    revenue: number
    cost: number
    profit: number
    margin: number
    unitsSold: number
  }[]
  
  byCategory: {
    categoryId: string
    categoryName: string
    revenue: number
    cost: number
    profit: number
    margin: number
  }[]
  
  trend: {
    date: string
    revenue: number
    cost: number
    profit: number
  }[]
}

export interface ReportFilters {
  startDate?: Date
  endDate?: Date
  period?: 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom'
  categoryId?: string
  supplierId?: string
  productId?: string
  userId?: string
  paymentMethod?: string
}

export type ExportFormat = 'pdf' | 'excel' | 'csv'
