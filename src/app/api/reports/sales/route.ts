import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'

// GET /api/reports/sales
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const period = searchParams.get('period') || 'month'

    // Calculate date range
    const now = new Date()
    let start: Date
    let end: Date = now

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
      case 'quarter':
        start = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
        break
      case 'year':
        start = new Date(now.getFullYear(), 0, 1)
        break
      default:
        start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1)
        end = endDate ? new Date(endDate) : now
    }

    // Get sales data
    const sales = await db.sale.findMany({
      where: {
        saleDate: { gte: start, lte: end },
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
        user: { select: { name: true } },
      },
      orderBy: { saleDate: 'asc' },
    })

    // Calculate totals
    const totalSales = sales.reduce((sum, s) => sum + s.total, 0)
    const totalTransactions = sales.length
    const averageTicket = totalTransactions > 0 ? totalSales / totalTransactions : 0

    // Group by payment method
    const byPaymentMethod = sales.reduce((acc, sale) => {
      const method = sale.paymentMethod
      if (!acc[method]) {
        acc[method] = { count: 0, total: 0 }
      }
      acc[method].count++
      acc[method].total += sale.total
      return acc
    }, {} as Record<string, { count: number; total: number }>)

    // Group by day
    const byDayMap = sales.reduce((acc, sale) => {
      const date = sale.saleDate.toISOString().split('T')[0]
      if (!acc[date]) {
        acc[date] = { date, total: 0, count: 0 }
      }
      acc[date].total += sale.total
      acc[date].count++
      return acc
    }, {} as Record<string, { date: string; total: number; count: number }>)

    const byDay = Object.values(byDayMap).sort((a, b) => a.date.localeCompare(b.date))

    // Top products
    const productSales = new Map<string, { name: string; quantity: number; total: number }>()
    
    for (const sale of sales) {
      for (const detail of sale.details) {
        const productId = detail.productId
        const existing = productSales.get(productId) || { name: detail.product?.name || 'Desconocido', quantity: 0, total: 0 }
        existing.quantity += detail.quantity
        existing.total += detail.subtotal
        productSales.set(productId, existing)
      }
    }

    const topProducts = Array.from(productSales.entries())
      .map(([productId, data]) => ({ productId, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10)

    // Top categories
    const categorySales = new Map<string, { name: string; total: number; count: number }>()
    
    for (const sale of sales) {
      for (const detail of sale.details) {
        const categoryId = detail.product?.categoryId || 'uncategorized'
        const categoryName = detail.product?.category?.name || 'Sin categoría'
        const existing = categorySales.get(categoryId) || { name: categoryName, total: 0, count: 0 }
        existing.total += detail.subtotal
        existing.count++
        categorySales.set(categoryId, existing)
      }
    }

    const topCategories = Array.from(categorySales.entries())
      .map(([categoryId, data]) => ({ categoryId, ...data }))
      .sort((a, b) => b.total - a.total)

    // Group by hour
    const byHourMap = new Map<number, { hour: number; total: number; count: number }>()
    for (let i = 0; i < 24; i++) {
      byHourMap.set(i, { hour: i, total: 0, count: 0 })
    }
    
    for (const sale of sales) {
      const hour = sale.saleDate.getHours()
      const existing = byHourMap.get(hour)!
      existing.total += sale.total
      existing.count++
    }

    const byHour = Array.from(byHourMap.values())

    return NextResponse.json({
      success: true,
      data: {
        period: `${start.toISOString().split('T')[0]} - ${end.toISOString().split('T')[0]}`,
        totalSales,
        totalTransactions,
        averageTicket,
        byPaymentMethod: Object.entries(byPaymentMethod).map(([method, data]) => ({
          method,
          ...data,
        })),
        byDay,
        byHour,
        topProducts,
        topCategories,
        sales: sales.map(s => ({
          id: s.id,
          invoiceNumber: s.invoiceNumber,
          saleDate: s.saleDate,
          total: s.total,
          paymentMethod: s.paymentMethod,
          customerName: s.customerName,
          user: s.user,
        })),
      },
    })
  } catch (error) {
    console.error('Sales report error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al generar reporte' },
      { status: 500 }
    )
  }
}
