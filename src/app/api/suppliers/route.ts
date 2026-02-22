import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { supplierSchema } from '@/lib/validators'
import { getCurrentUser } from '@/lib/auth/auth'

// GET /api/suppliers - List suppliers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const all = searchParams.get('all') === 'true'

    const where: any = {
      isActive: true,
      ...(search && {
        OR: [
          { name: { contains: search } },
          { nit: { contains: search } },
          { contactName: { contains: search } },
        ],
      }),
    }

    const suppliers = await db.supplier.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { purchases: true } },
      },
    })

    const result = suppliers.map(s => ({
      ...s,
      purchaseCount: (s as any)._count?.purchases || 0,
    }))

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error('Get suppliers error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener proveedores' },
      { status: 500 }
    )
  }
}

// POST /api/suppliers - Create supplier
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const validation = supplierSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    // Check for duplicate NIT
    if (validation.data.nit) {
      const existing = await db.supplier.findFirst({
        where: { nit: validation.data.nit },
      })
      if (existing) {
        return NextResponse.json(
          { success: false, error: 'Ya existe un proveedor con este NIT' },
          { status: 400 }
        )
      }
    }

    const supplier = await db.supplier.create({
      data: validation.data,
    })

    return NextResponse.json({ success: true, data: supplier })
  } catch (error) {
    console.error('Create supplier error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al crear proveedor' },
      { status: 500 }
    )
  }
}
