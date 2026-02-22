import { NextResponse } from 'next/server'
import { getCurrentUserWithData, refreshTokens } from '@/lib/auth/auth'

export async function GET() {
  try {
    const user = await getCurrentUserWithData()
    
    if (!user) {
      // Try to refresh tokens
      const refreshResult = await refreshTokens()
      
      if (!refreshResult.success) {
        return NextResponse.json(
          { success: false, error: 'No autenticado' },
          { status: 401 }
        )
      }
      
      return NextResponse.json({
        success: true,
        user: refreshResult.user,
      })
    }
    
    return NextResponse.json({
      success: true,
      user,
    })
  } catch (error) {
    console.error('Get current user error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener usuario' },
      { status: 500 }
    )
  }
}
