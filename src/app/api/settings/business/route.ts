import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'
import { businessConfigSchema } from '@/lib/validators'

// GET /api/settings/business - Get business config
export async function GET() {
  try {
    let config = await db.businessConfig.findFirst()
    
    // Create default config if not exists
    if (!config) {
      config = await db.businessConfig.create({
        data: {
          name: 'Mi Negocio',
          currency: 'COP',
          taxRate: 0,
          lowStockAlert: 10,
          ticketWidth: 58,
        },
      })
    }
    
    return NextResponse.json({ success: true, data: config })
  } catch (error) {
    console.error('Get business config error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener configuración' },
      { status: 500 }
    )
  }
}

// PUT /api/settings/business - Update business config
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const validation = businessConfigSchema.partial().safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const existing = await db.businessConfig.findFirst()
    
    let config
    if (existing) {
      config = await db.businessConfig.update({
        where: { id: existing.id },
        data: validation.data,
      })
    } else {
      config = await db.businessConfig.create({
        data: {
          name: validation.data.name || 'Mi Negocio',
          currency: validation.data.currency || 'COP',
          taxRate: validation.data.taxRate || 0,
          lowStockAlert: validation.data.lowStockAlert || 10,
          ticketWidth: validation.data.ticketWidth || 58,
          ...validation.data,
        },
      })
    }

    return NextResponse.json({ success: true, data: config })
  } catch (error) {
    console.error('Update business config error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al actualizar configuración' },
      { status: 500 }
    )
  }
}
