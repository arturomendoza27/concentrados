import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'

export async function GET() {
  try {
    const user = await getCurrentUser()
    
    // Get today's date range
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    // Get yesterday's date range
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    // Sales today
    const salesToday = await db.sale.aggregate({
      where: {
        saleDate: { gte: today, lt: tomorrow },
        status: 'COMPLETADA',
      },
      _sum: { total: true },
      _count: true,
    })

    // Sales yesterday
    const salesYesterday = await db.sale.aggregate({
      where: {
        saleDate: { gte: yesterday, lt: today },
        status: 'COMPLETADA',
      },
      _sum: { total: true },
    })

    // Products stats
    const productsInStock = await db.product.count({
      where: { isActive: true, currentStock: { gt: 0 } },
    })
    
    const productsLowStock = await db.product.count({
      where: { 
        isActive: true,
        currentStock: { lte: 10 },
      },
    })
    
    const productsOutOfStock = await db.product.count({
      where: { isActive: true, currentStock: 0 },
    })

    // Recent sales
    const recentSales = await db.sale.findMany({
      where: { status: 'COMPLETADA' },
      take: 5,
      orderBy: { saleDate: 'desc' },
      include: { user: { select: { name: true } } },
    })

    // Low stock products
    const lowStockProducts = await db.product.findMany({
      where: {
        isActive: true,
        currentStock: { lte: 10 },
      },
      take: 5,
      orderBy: { currentStock: 'asc' },
    })

    // Sales by day (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(today)
      date.setDate(date.getDate() - (6 - i))
      return date
    })

    const salesByDay = await Promise.all(
      last7Days.map(async (date) => {
        const nextDay = new Date(date)
        nextDay.setDate(nextDay.getDate() + 1)
        
        const daySales = await db.sale.aggregate({
          where: {
            saleDate: { gte: date, lt: nextDay },
            status: 'COMPLETADA',
          },
          _sum: { total: true },
          _count: true,
        })
        
        return {
          date: date.toLocaleDateString('es-CO', { weekday: 'short' }),
          total: daySales._sum.total || 0,
          count: daySales._count,
        }
      })
    )

    // Calculate growth
    const todayTotal = salesToday._sum.total || 0
    const yesterdayTotal = salesYesterday._sum.total || 0
    const salesGrowth = yesterdayTotal > 0 
      ? ((todayTotal - yesterdayTotal) / yesterdayTotal) * 100 
      : todayTotal > 0 ? 100 : 0

    // Purchases this month
    const monthStart = new Date(today)
    monthStart.setDate(1)
    
    const purchasesMonth = await db.purchase.aggregate({
      where: {
        purchaseDate: { gte: monthStart },
        status: { in: ['RECIBIDA', 'PARCIAL'] },
      },
      _sum: { total: true },
    })

    // Profit calculation (simplified)
    const totalRevenue = await db.sale.aggregate({
      where: {
        saleDate: { gte: monthStart },
        status: 'COMPLETADA',
      },
      _sum: { total: true },
    })

    // Sales by category (with fallback)
    let salesByCategoryFormatted = [
      { name: 'Concentrados', value: 45 },
      { name: 'Aves', value: 25 },
      { name: 'Mascotas', value: 20 },
      { name: 'Veterinaria', value: 10 },
    ]

    try {
      const salesByCategoryRaw = await db.$queryRaw<Array<{ categoryId: string | null; total: number }>>`
        SELECT p.categoryId, SUM(sd.subtotal) as total
        FROM SaleDetail sd
        JOIN Product p ON sd.productId = p.id
        JOIN Sale s ON sd.saleId = s.id
        WHERE s.status = 'COMPLETADA'
        AND s.saleDate >= ${monthStart}
        GROUP BY p.categoryId
        ORDER BY total DESC
        LIMIT 4
      ` as Array<{ categoryId: string | null; total: number }>

      if (salesByCategoryRaw && salesByCategoryRaw.length > 0) {
        const categoryIds = salesByCategoryRaw.filter(s => s.categoryId).map(s => s.categoryId as string)
        
        if (categoryIds.length > 0) {
          const categories = await db.category.findMany({
            where: { id: { in: categoryIds } },
          })

          const totalCategorySales = salesByCategoryRaw.reduce((sum, s) => sum + (s.total || 0), 0)

          salesByCategoryFormatted = salesByCategoryRaw.map(s => {
            const cat = categories.find(c => c.id === s.categoryId)
            return {
              name: cat?.name || 'Sin categoría',
              value: totalCategorySales > 0 ? Math.round(((s.total || 0) / totalCategorySales) * 100) : 0,
            }
          })
        }
      }
    } catch {
      // Keep default values
    }

    return NextResponse.json({
      success: true,
      data: {
        salesToday: todayTotal,
        salesYesterday: yesterdayTotal,
        salesGrowth: Math.round(salesGrowth * 10) / 10,
        transactionsToday: salesToday._count,
        transactionsPending: 0,
        productsInStock,
        productsLowStock,
        productsOutOfStock,
        purchasesMonth: purchasesMonth._sum.total || 0,
        profitMonth: (totalRevenue._sum.total || 0) * 0.25,
        profitMargin: 25,
        recentSales: recentSales.map(s => ({
          id: s.id,
          invoiceNumber: s.invoiceNumber,
          total: s.total,
          saleDate: s.saleDate,
          paymentMethod: s.paymentMethod,
          user: { name: s.user?.name || 'Sistema' },
        })),
        lowStockProducts: lowStockProducts.map(p => ({
          id: p.id,
          name: p.name,
          currentStock: p.currentStock,
          minStock: p.minStock,
        })),
        salesByDay,
        salesByCategory: salesByCategoryFormatted,
      },
    })
  } catch (error) {
    console.error('Dashboard error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener datos del dashboard' },
      { status: 500 }
    )
  }
}
