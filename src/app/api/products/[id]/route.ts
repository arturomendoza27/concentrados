import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'
import { productSchema } from '@/lib/validators'

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/products/[id] - Get single product
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    
    const product = await db.product.findUnique({
      where: { id },
      include: {
        category: true,
        stockByWarehouse: {
          include: { warehouse: true },
        },
      },
    })

    if (!product) {
      return NextResponse.json(
        { success: false, error: 'Producto no encontrado' },
        { status: 404 }
      )
    }

    // Get recent movements
    const movements = await db.inventoryMovement.findMany({
      where: { productId: id },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true } } },
    })

    return NextResponse.json({
      success: true,
      data: {
        ...product,
        isLowStock: product.currentStock <= product.minStock,
        profitMargin: product.costPrice > 0
          ? Math.round(((product.salePrice - product.costPrice) / product.costPrice) * 100 * 100) / 100
          : 0,
        recentMovements: movements,
      },
    })
  } catch (error) {
    console.error('Get product error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener producto' },
      { status: 500 }
    )
  }
}

// PUT /api/products/[id] - Update product
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const validation = productSchema.partial().safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const existing = await db.product.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Producto no encontrado' },
        { status: 404 }
      )
    }

    // Check for duplicate SKU or barcode
    if (validation.data.sku && validation.data.sku !== existing.sku) {
      const dup = await db.product.findUnique({ where: { sku: validation.data.sku } })
      if (dup) {
        return NextResponse.json({ success: false, error: 'SKU ya existe' }, { status: 400 })
      }
    }

    if (validation.data.barcode && validation.data.barcode !== existing.barcode) {
      const dup = await db.product.findUnique({ where: { barcode: validation.data.barcode } })
      if (dup) {
        return NextResponse.json({ success: false, error: 'Código de barras ya existe' }, { status: 400 })
      }
    }

    const product = await db.product.update({
      where: { id },
      data: validation.data,
      include: { category: true },
    })

    return NextResponse.json({ success: true, data: product })
  } catch (error) {
    console.error('Update product error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al actualizar producto' },
      { status: 500 }
    )
  }
}

// DELETE /api/products/[id] - Delete product (soft delete)
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const { id } = await params
    
    const product = await db.product.update({
      where: { id },
      data: { isActive: false },
    })

    return NextResponse.json({ success: true, message: 'Producto desactivado' })
  } catch (error) {
    console.error('Delete product error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al eliminar producto' },
      { status: 500 }
    )
  }
}
