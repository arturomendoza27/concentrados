import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'
import { openCashRegisterSchema, closeCashRegisterSchema } from '@/lib/validators'

// GET /api/cash-register - Get active cash register
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    // Get active cash register for current user
    const activeCash = await db.cashRegister.findFirst({
      where: {
        userId: user.userId,
        status: 'ABIERTA',
      },
      include: {
        sales: {
          where: { status: 'COMPLETADA' },
          select: {
            id: true,
            total: true,
            paymentMethod: true,
            saleDate: true,
          },
          orderBy: { saleDate: 'desc' },
          take: 20,
        },
      },
    })

    if (!activeCash) {
      return NextResponse.json({ 
        success: true, 
        data: null,
        message: 'No hay caja abierta' 
      })
    }

    // Calculate summary
    const salesSummary = await db.sale.aggregate({
      where: {
        cashRegisterId: activeCash.id,
        status: 'COMPLETADA',
      },
      _count: true,
      _sum: { total: true },
    })

    const byPaymentMethod = await db.sale.groupBy({
      by: ['paymentMethod'],
      where: {
        cashRegisterId: activeCash.id,
        status: 'COMPLETADA',
      },
      _count: true,
      _sum: { total: true },
    })

    return NextResponse.json({
      success: true,
      data: {
        ...activeCash,
        summary: {
          totalSales: salesSummary._sum.total || 0,
          salesCount: salesSummary._count,
          expectedBalance: activeCash.openingBalance + (salesSummary._sum.total || 0),
          byPaymentMethod: byPaymentMethod.map(p => ({
            method: p.paymentMethod,
            count: p._count,
            total: p._sum.total || 0,
          })),
        },
      },
    })
  } catch (error) {
    console.error('Get cash register error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener caja' },
      { status: 500 }
    )
  }
}

// POST /api/cash-register - Open cash register
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const validation = openCashRegisterSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    // Check if user already has an open cash register
    const existingOpen = await db.cashRegister.findFirst({
      where: { userId: user.userId, status: 'ABIERTA' },
    })

    if (existingOpen) {
      return NextResponse.json(
        { success: false, error: 'Ya tienes una caja abierta' },
        { status: 400 }
      )
    }

    const cashRegister = await db.cashRegister.create({
      data: {
        userId: user.userId,
        openingBalance: validation.data.openingBalance,
        name: validation.data.name,
        notes: validation.data.notes,
        status: 'ABIERTA',
      },
    })

    return NextResponse.json({ success: true, data: cashRegister })
  } catch (error) {
    console.error('Open cash register error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al abrir caja' },
      { status: 500 }
    )
  }
}

// PUT /api/cash-register - Close cash register
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const validation = closeCashRegisterSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const activeCash = await db.cashRegister.findFirst({
      where: { userId: user.userId, status: 'ABIERTA' },
    })

    if (!activeCash) {
      return NextResponse.json(
        { success: false, error: 'No hay caja abierta' },
        { status: 400 }
      )
    }

    const closedCash = await db.cashRegister.update({
      where: { id: activeCash.id },
      data: {
        closingBalance: validation.data.actualBalance,
        closedAt: new Date(),
        status: 'CERRADA',
        notes: validation.data.notes ? `${activeCash.notes || ''}\n${validation.data.notes}` : activeCash.notes,
      },
    })

    return NextResponse.json({ 
      success: true, 
      data: closedCash,
      summary: {
        expectedBalance: activeCash.openingBalance + activeCash.totalSales,
        actualBalance: validation.data.actualBalance,
        difference: validation.data.actualBalance - (activeCash.openingBalance + activeCash.totalSales),
      },
    })
  } catch (error) {
    console.error('Close cash register error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al cerrar caja' },
      { status: 500 }
    )
  }
}
