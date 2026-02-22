import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth/auth'
import { registerSchema } from '@/lib/validators'
import { Role } from '@prisma/client'

export async function POST(request: NextRequest) {
  try {
    // Check if any users exist
    const userCount = await db.user.count()
    
    if (userCount > 0) {
      return NextResponse.json(
        { success: false, error: 'Ya existen usuarios en el sistema' },
        { status: 400 }
      )
    }
    
    const body = await request.json()
    
    // Validate input
    const validation = registerSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Datos inválidos',
          details: validation.error.flatten().fieldErrors 
        },
        { status: 400 }
      )
    }
    
    const { name, email, password, role } = validation.data
    
    // Check if email already exists
    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase() },
    })
    
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'El email ya está registrado' },
        { status: 400 }
      )
    }
    
    // Hash password
    const hashedPassword = await hashPassword(password)
    
    // Create admin user
    const user = await db.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        role: role || Role.ADMIN,
        isActive: true,
      },
    })
    
    // Create default business config
    await db.businessConfig.create({
      data: {
        name: 'Mi Negocio',
        currency: 'COP',
        taxRate: 0,
        lowStockAlert: 10,
        ticketWidth: 58,
      },
    })
    
    // Create default warehouse
    await db.warehouse.create({
      data: {
        name: 'Bodega Principal',
        code: 'BP001',
        isDefault: true,
      },
    })
    
    // Create default categories
    const categories = [
      { name: 'Concentrados', description: 'Alimentos concentrados para animales', color: '#22c55e', icon: 'Package' },
      { name: 'Aves de Corral', description: 'Insumos para aves de corral', color: '#f59e0b', icon: 'Bird' },
      { name: 'Mascotas', description: 'Productos para mascotas', color: '#ec4899', icon: 'Heart' },
      { name: 'Veterinaria', description: 'Medicamentos y productos veterinarios', color: '#3b82f6', icon: 'Pill' },
      { name: 'Herramientas', description: 'Herramientas y equipos', color: '#6b7280', icon: 'Wrench' },
    ]
    
    await db.category.createMany({
      data: categories.map((cat, index) => ({
        ...cat,
        sortOrder: index,
      })),
    })
    
    return NextResponse.json({
      success: true,
      message: 'Usuario administrador creado correctamente',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al crear usuario inicial' },
      { status: 500 }
    )
  }
}
