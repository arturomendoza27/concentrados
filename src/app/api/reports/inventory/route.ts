import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'

// GET /api/reports/inventory
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    // Get all products with stock
    const products = await db.product.findMany({
      where: { isActive: true },
      include: {
        category: true,
        stockByWarehouse: {
          include: { warehouse: true },
        },
      },
    })

    // Calculate totals
    const totalProducts = products.length
    let totalValue = 0
    let totalCost = 0
    
    const lowStock: Array<{
      productId: string
      productName: string
      currentStock: number
      minStock: number
      costValue: number
    }> = []

    const byCategoryMap = new Map<string, {
      categoryId: string
      categoryName: string
      productCount: number
      totalValue: number
      totalCost: number
    }>()

    for (const product of products) {
      const value = product.currentStock * product.salePrice
      const cost = product.currentStock * product.costPrice
      
      totalValue += value
      totalCost += cost

      // Check low stock
      if (product.currentStock <= product.minStock) {
        lowStock.push({
          productId: product.id,
          productName: product.name,
          currentStock: product.currentStock,
          minStock: product.minStock,
          costValue: cost,
        })
      }

      // Group by category
      const categoryId = product.categoryId || 'uncategorized'
      const categoryName = product.category?.name || 'Sin categoría'
      
      const existing = byCategoryMap.get(categoryId) || {
        categoryId,
        categoryName,
        productCount: 0,
        totalValue: 0,
        totalCost: 0,
      }
      
      existing.productCount++
      existing.totalValue += value
      existing.totalCost += cost
      byCategoryMap.set(categoryId, existing)
    }

    const byCategory = Array.from(byCategoryMap.values())

    // Get recent movements
    const movements = await db.inventoryMovement.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true } },
        warehouse: { select: { name: true } },
        user: { select: { name: true } },
      },
    })

    // Movement summary
    const movementSummary = await db.inventoryMovement.groupBy({
      by: ['type'],
      _count: true,
      _sum: { totalCost: true },
    })

    return NextResponse.json({
      success: true,
      data: {
        totalProducts,
        totalValue,
        totalCost,
        potentialProfit: totalValue - totalCost,
        byCategory,
        lowStock: lowStock.sort((a, b) => a.currentStock - b.currentStock),
        recentMovements: movements.map(m => ({
          id: m.id,
          type: m.type,
          productName: m.product?.name,
          warehouseName: m.warehouse?.name,
          quantity: m.quantity,
          previousStock: m.previousStock,
          newStock: m.newStock,
          totalCost: m.totalCost,
          reason: m.reason,
          userName: m.user?.name,
          createdAt: m.createdAt,
        })),
        movementSummary: movementSummary.map(m => ({
          type: m.type,
          count: m._count,
          totalValue: m._sum.totalCost || 0,
        })),
      },
    })
  } catch (error) {
    console.error('Inventory report error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al generar reporte de inventario' },
      { status: 500 }
    )
  }
}
