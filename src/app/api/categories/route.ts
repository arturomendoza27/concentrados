import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { categorySchema } from '@/lib/validators'
import { getCurrentUser } from '@/lib/auth/auth'

// GET /api/categories - List categories
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const withProducts = searchParams.get('withProducts') === 'true'

    const categories = await db.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: withProducts ? {
        _count: { select: { products: { where: { isActive: true } } } },
      } : undefined,
    })

    const result = categories.map(cat => ({
      ...cat,
      productCount: withProducts ? (cat as any)._count?.products || 0 : undefined,
    }))

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error('Get categories error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener categorías' },
      { status: 500 }
    )
  }
}

// POST /api/categories - Create category
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const validation = categorySchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    // Check for duplicate name
    const existing = await db.category.findFirst({
      where: { name: validation.data.name },
    })
    
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'Ya existe una categoría con este nombre' },
        { status: 400 }
      )
    }

    const category = await db.category.create({
      data: validation.data,
    })

    return NextResponse.json({ success: true, data: category })
  } catch (error) {
    console.error('Create category error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al crear categoría' },
      { status: 500 }
    )
  }
}
