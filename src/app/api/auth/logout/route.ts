import { NextResponse } from 'next/server'
import { logoutUser } from '@/lib/auth/auth'

export async function POST() {
  try {
    await logoutUser()
    
    return NextResponse.json({ success: true, message: 'Sesión cerrada correctamente' })
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al cerrar sesión' },
      { status: 500 }
    )
  }
}
