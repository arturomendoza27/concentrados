import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'

// GET /api/reports/profit
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'month'

    // Calculate date range
    const now = new Date()
    let start: Date
    
    switch (period) {
      case 'today':
        start = new Date(now)
        start.setHours(0, 0, 0, 0)
        break
      case 'week':
        start = new Date(now)
        start.setDate(start.getDate() - 7)
        break
      case 'month':
        start = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      case 'year':
        start = new Date(now.getFullYear(), 0, 1)
        break
      default:
        start = new Date(now.getFullYear(), now.getMonth(), 1)
    }

    // Get sales with details
    const sales = await db.sale.findMany({
      where: {
        saleDate: { gte: start },
        status: 'COMPLETADA',
      },
      include: {
        details: {
          include: {
            product: {
              include: { category: true },
            },
          },
        },
      },
    })

    // Get expenses
    const expenses = await db.expense.aggregate({
      where: {
        expenseDate: { gte: start },
      },
      _sum: { amount: true },
    })

    // Calculate revenue and cost
    let totalRevenue = 0
    let totalCost = 0
    const productProfits = new Map<string, { 
      productId: string
      productName: string
      categoryId?: string
      categoryName?: string
      revenue: number
      cost: number
      unitsSold: number
    }>()

    for (const sale of sales) {
      for (const detail of sale.details) {
        const revenue = detail.subtotal
        const cost = detail.quantity * (detail.product?.costPrice || 0)
        
        totalRevenue += revenue
        totalCost += cost

        // Track by product
        const productId = detail.productId
        const existing = productProfits.get(productId) || {
          productId,
          productName: detail.product?.name || 'Desconocido',
          categoryId: detail.product?.categoryId || undefined,
          categoryName: detail.product?.category?.name || undefined,
          revenue: 0,
          cost: 0,
          unitsSold: 0,
        }
        existing.revenue += revenue
        existing.cost += cost
        existing.unitsSold += detail.quantity
        productProfits.set(productId, existing)
      }
    }

    const grossProfit = totalRevenue - totalCost
    const grossMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0
    const totalExpenses = expenses._sum.amount || 0
    const netProfit = grossProfit - totalExpenses
    const netMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0

    // Profit by product
    const byProduct = Array.from(productProfits.values())
      .map(p => ({
        ...p,
        profit: p.revenue - p.cost,
        margin: p.revenue > 0 ? ((p.revenue - p.cost) / p.revenue) * 100 : 0,
      }))
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 20)

    // Profit by category
    const categoryProfits = new Map<string, { 
      categoryId: string
      categoryName: string
      revenue: number
      cost: number
    }>()

    for (const product of byProduct) {
      if (product.categoryId && product.categoryName) {
        const existing = categoryProfits.get(product.categoryId) || {
          categoryId: product.categoryId,
          categoryName: product.categoryName,
          revenue: 0,
          cost: 0,
        }
        existing.revenue += product.revenue
        existing.cost += product.cost
        categoryProfits.set(product.categoryId, existing)
      }
    }

    const byCategory = Array.from(categoryProfits.values())
      .map(c => ({
        ...c,
        profit: c.revenue - c.cost,
        margin: c.revenue > 0 ? ((c.revenue - c.cost) / c.revenue) * 100 : 0,
      }))
      .sort((a, b) => b.profit - a.profit)

    // Daily trend
    const dailyTrend = new Map<string, { date: string; revenue: number; cost: number }>()
    
    for (const sale of sales) {
      const date = sale.saleDate.toISOString().split('T')[0]
      const existing = dailyTrend.get(date) || { date, revenue: 0, cost: 0 }
      
      for (const detail of sale.details) {
        existing.revenue += detail.subtotal
        existing.cost += detail.quantity * (detail.product?.costPrice || 0)
      }
      
      dailyTrend.set(date, existing)
    }

    const trend = Array.from(dailyTrend.values())
      .map(t => ({
        ...t,
        profit: t.revenue - t.cost,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))

    return NextResponse.json({
      success: true,
      data: {
        period: period,
        totalRevenue,
        totalCost,
        grossProfit,
        grossMargin,
        expenses: totalExpenses,
        netProfit,
        netMargin,
        byProduct,
        byCategory,
        trend,
      },
    })
  } catch (error) {
    console.error('Profit report error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al generar reporte de ganancias' },
      { status: 500 }
    )
  }
}
