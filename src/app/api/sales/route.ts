import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { saleSchema } from '@/lib/validators'
import { getCurrentUser } from '@/lib/auth/auth'
import { generateInvoiceNumber } from '@/lib/utils/format'
import { calculateItemsTotal, calculateChange } from '@/lib/utils/calculations'

// GET /api/sales - List sales
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: any = {
      ...(startDate && { saleDate: { gte: new Date(startDate) } }),
      ...(endDate && { saleDate: { lte: new Date(endDate) } }),
      ...(status && { status }),
    }

    const [sales, total] = await Promise.all([
      db.sale.findMany({
        where,
        include: {
          user: { select: { id: true, name: true } },
          details: {
            include: {
              product: { select: { id: true, name: true, sku: true } },
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { saleDate: 'desc' },
      }),
      db.sale.count({ where }),
    ])

    return NextResponse.json({
      success: true,
      data: sales,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Get sales error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener ventas' },
      { status: 500 }
    )
  }
}

// POST /api/sales - Create sale
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const validation = saleSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { details, customerName, customerPhone, customerDoc, paymentMethod, cashReceived, discount, notes } = validation.data

    // Validate stock availability
    for (const item of details) {
      const product = await db.product.findUnique({ where: { id: item.productId } })
      if (!product) {
        return NextResponse.json(
          { success: false, error: `Producto ${item.productId} no encontrado` },
          { status: 400 }
        )
      }
      if (product.currentStock < item.quantity) {
        return NextResponse.json(
          { success: false, error: `Stock insuficiente para ${product.name}` },
          { status: 400 }
        )
      }
    }

    // Calculate totals
    const itemsForCalc = details.map(d => ({
      quantity: d.quantity,
      unitPrice: d.unitPrice,
      discount: d.discount || 0,
    }))
    const { subtotal, total } = calculateItemsTotal(itemsForCalc)
    const change = cashReceived ? calculateChange(total, cashReceived) : 0

    // Generate invoice number
    const invoiceNumber = generateInvoiceNumber('V')

    // Get active cash register
    const activeCash = await db.cashRegister.findFirst({
      where: { userId: user.userId, status: 'ABIERTA' },
    })

    // Create sale with transaction
    const sale = await db.$transaction(async (tx) => {
      // Create sale
      const newSale = await tx.sale.create({
        data: {
          invoiceNumber,
          userId: user.userId,
          cashRegisterId: activeCash?.id,
          subtotal,
          total,
          discount: discount || 0,
          paymentMethod,
          cashReceived,
          change: change > 0 ? change : null,
          customerName,
          customerPhone,
          customerDoc,
          notes,
          status: 'COMPLETADA',
          details: {
            create: details.map(d => ({
              productId: d.productId,
              quantity: d.quantity,
              unitPrice: d.unitPrice,
              discount: d.discount || 0,
              subtotal: d.quantity * d.unitPrice - (d.discount || 0),
              isBulk: d.isBulk || false,
              bulkUnit: d.bulkUnit,
              bulkWeight: d.bulkWeight,
              notes: d.notes,
            })),
          },
        },
        include: {
          details: { include: { product: true } },
        },
      })

      // Update stock and create movements
      for (const item of details) {
        const product = await tx.product.findUnique({ where: { id: item.productId } })
        if (!product) continue

        const newStock = product.currentStock - item.quantity

        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: newStock },
        })

        await tx.inventoryMovement.create({
          data: {
            productId: item.productId,
            type: 'SALIDA',
            quantity: item.quantity,
            previousStock: product.currentStock,
            newStock,
            unitCost: product.costPrice,
            totalCost: item.quantity * product.costPrice,
            referenceType: 'SALE',
            referenceId: newSale.id,
            reason: `Venta ${invoiceNumber}`,
            userId: user.userId,
          },
        })
      }

      // Update cash register
      if (activeCash) {
        const updateData: any = {
          totalSales: { increment: total },
        }
        
        if (paymentMethod === 'EFECTIVO') {
          updateData.totalCash = { increment: total }
        } else if (paymentMethod === 'TRANSFERENCIA') {
          updateData.totalTransfer = { increment: total }
        } else if (paymentMethod === 'TARJETA') {
          updateData.totalCard = { increment: total }
        }

        await tx.cashRegister.update({
          where: { id: activeCash.id },
          data: updateData,
        })
      }

      return newSale
    })

    return NextResponse.json({ success: true, data: sale })
  } catch (error) {
    console.error('Create sale error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al crear venta' },
      { status: 500 }
    )
  }
}
