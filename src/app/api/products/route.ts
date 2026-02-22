import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'
import { productSchema } from '@/lib/validators'

// GET /api/products - List products with filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const categoryId = searchParams.get('categoryId')
    const barcode = searchParams.get('barcode')
    const lowStock = searchParams.get('lowStock') === 'true'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const all = searchParams.get('all') === 'true'

    const where: any = {
      isActive: true,
      ...(search && {
        OR: [
          { name: { contains: search } },
          { sku: { contains: search } },
          { barcode: { contains: search } },
        ],
      }),
      ...(categoryId && { categoryId }),
      ...(barcode && { barcode }),
      ...(lowStock && {
        currentStock: { lte: db.product.fields.minStock },
      }),
    }

    if (all) {
      const products = await db.product.findMany({
        where,
        include: {
          category: true,
        },
        orderBy: { name: 'asc' },
      })
      
      return NextResponse.json({ success: true, data: products })
    }

    const [products, total] = await Promise.all([
      db.product.findMany({
        where,
        include: {
          category: true,
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      db.product.count({ where }),
    ])

    // Add calculated fields
    const productsWithStats = products.map(p => ({
      ...p,
      isLowStock: p.currentStock <= p.minStock,
      profitMargin: p.costPrice > 0 
        ? Math.round(((p.salePrice - p.costPrice) / p.costPrice) * 100 * 100) / 100 
        : 0,
    }))

    return NextResponse.json({
      success: true,
      data: productsWithStats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Get products error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener productos' },
      { status: 500 }
    )
  }
}

// POST /api/products - Create product
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const validation = productSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const data = validation.data

    // Check for duplicate SKU or barcode
    if (data.sku) {
      const existingSku = await db.product.findUnique({ where: { sku: data.sku } })
      if (existingSku) {
        return NextResponse.json(
          { success: false, error: 'Ya existe un producto con este SKU' },
          { status: 400 }
        )
      }
    }

    if (data.barcode) {
      const existingBarcode = await db.product.findUnique({ where: { barcode: data.barcode } })
      if (existingBarcode) {
        return NextResponse.json(
          { success: false, error: 'Ya existe un producto con este código de barras' },
          { status: 400 }
        )
      }
    }

    const product = await db.product.create({
      data: {
        ...data,
        categoryId: data.categoryId || null,
      },
      include: { category: true },
    })

    // Create initial stock movement if stock > 0
    if (data.currentStock > 0) {
      await db.inventoryMovement.create({
        data: {
          productId: product.id,
          type: 'ENTRADA',
          quantity: data.currentStock,
          previousStock: 0,
          newStock: data.currentStock,
          unitCost: data.costPrice,
          totalCost: data.currentStock * data.costPrice,
          referenceType: 'INITIAL',
          reason: 'Stock inicial',
          userId: user.userId,
        },
      })
    }

    return NextResponse.json({ success: true, data: product })
  } catch (error) {
    console.error('Create product error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al crear producto' },
      { status: 500 }
    )
  }
}
