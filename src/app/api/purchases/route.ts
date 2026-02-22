import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'

// GET /api/purchases - List purchases
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const supplierId = searchParams.get('supplierId')

    const where: any = {}
    if (supplierId) where.supplierId = supplierId

    const [purchases, total] = await Promise.all([
      db.purchase.findMany({
        where,
        include: {
          supplier: true,
          user: { select: { name: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { purchaseDate: 'desc' },
      }),
      db.purchase.count({ where }),
    ])

    return NextResponse.json({
      success: true,
      data: purchases,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Get purchases error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener compras' },
      { status: 500 }
    )
  }
}
