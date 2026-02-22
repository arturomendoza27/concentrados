import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/sales/[id] - Get sale detail
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    
    const sale = await db.sale.findUnique({
      where: { id },
      include: {
        user: { select: { name: true } },
        details: {
          include: {
            product: { select: { name: true } },
          },
        },
      },
    })

    if (!sale) {
      return NextResponse.json(
        { success: false, error: 'Venta no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: sale,
    })
  } catch (error) {
    console.error('Get sale error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener venta' },
      { status: 500 }
    )
  }
}
