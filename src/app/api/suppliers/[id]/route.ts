import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'
import { supplierSchema } from '@/lib/validators'

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/suppliers/[id]
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    
    const supplier = await db.supplier.findUnique({
      where: { id },
      include: {
        _count: { select: { purchases: true } },
      },
    })

    if (!supplier) {
      return NextResponse.json(
        { success: false, error: 'Proveedor no encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        ...supplier,
        purchaseCount: (supplier as any)._count?.purchases || 0,
      },
    })
  } catch (error) {
    console.error('Get supplier error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener proveedor' },
      { status: 500 }
    )
  }
}

// PUT /api/suppliers/[id]
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const validation = supplierSchema.partial().safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const supplier = await db.supplier.update({
      where: { id },
      data: validation.data,
    })

    return NextResponse.json({ success: true, data: supplier })
  } catch (error) {
    console.error('Update supplier error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al actualizar proveedor' },
      { status: 500 }
    )
  }
}

// DELETE /api/suppliers/[id]
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const { id } = await params
    
    const supplier = await db.supplier.update({
      where: { id },
      data: { isActive: false },
    })

    return NextResponse.json({ success: true, message: 'Proveedor desactivado' })
  } catch (error) {
    console.error('Delete supplier error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al eliminar proveedor' },
      { status: 500 }
    )
  }
}
